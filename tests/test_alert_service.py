"""Tests for timezone-safe alert cooldowns, email delivery, and resilient worker cycles."""

from datetime import UTC, datetime, timedelta
from unittest.mock import MagicMock, patch
import uuid

from src.alert_service import _as_utc, evaluate_alerts
from src.alert_worker import run_once
from src.db.models import Alert, AlertDelivery, User
from src.db.session import get_session
from src.db.sqlite import initialize_database


def test_as_utc_normalizes_naive_and_aware_datetimes() -> None:
    naive = datetime(2026, 12, 26, 10, 0, 0)
    normalized = _as_utc(naive)
    assert normalized is not None and normalized.tzinfo == UTC
    assert _as_utc(None) is None


def test_evaluate_alerts_handles_naive_cooldown_and_sends_email() -> None:
    initialize_database()
    now = datetime.now(UTC)
    uid = f"alert-user-{uuid.uuid4()}"
    alert_cooldown_id = f"alert-cd-{uuid.uuid4()}"
    alert_fire_id = f"alert-fire-{uuid.uuid4()}"

    with get_session() as session:
        session.add(User(id=uid, email=f"{uid}@test.local", email_verified=True, created_at=now, updated_at=now))
        session.flush()
        # Naive datetime simulating SQLite storage 5 minutes ago (still inside 60-min cooldown)
        naive_recent = (now - timedelta(minutes=5)).replace(tzinfo=None)
        session.add(
            Alert(
                id=alert_cooldown_id,
                user_id=uid,
                symbol="TCS.NS",
                rule="price_above",
                threshold=3000.0,
                active=True,
                cooldown_minutes=60,
                last_triggered_at=naive_recent,
                created_at=now,
            )
        )
        # No prior trigger -> should fire and email
        session.add(
            Alert(
                id=alert_fire_id,
                user_id=uid,
                symbol="INFY.NS",
                rule="price_below",
                threshold=2000.0,
                active=True,
                cooldown_minutes=60,
                last_triggered_at=None,
                created_at=now,
            )
        )
        session.commit()

    fake_market = MagicMock()
    fake_market.quote.side_effect = lambda sym: {"symbol": sym, "price": 3500.0 if sym == "TCS.NS" else 1500.0, "change_pct": 1.2}

    try:
        with patch("src.alert_service.send_alert_email") as mock_send:
            with get_session() as session:
                results = evaluate_alerts(session, fake_market, send_email=True)

        by_id = {r["alert_id"]: r for r in results}
        assert by_id[alert_cooldown_id]["status"] == "cooldown"
        assert by_id[alert_fire_id]["status"] == "sent"
        matching_calls = [c for c in mock_send.call_args_list if c[0][0] == f"{uid}@test.local"]
        assert len(matching_calls) == 1
        sent_recipient, sent_symbol, sent_body = matching_calls[0][0]
        assert sent_recipient == f"{uid}@test.local"
        assert sent_symbol == "INFY.NS"
        assert "not SEBI-registered" in sent_body

        # Check delivery row recorded
        with get_session() as session:
            deliveries = session.query(AlertDelivery).filter(AlertDelivery.alert_id == alert_fire_id).all()
            assert len(deliveries) == 1
            assert deliveries[0].status == "sent"
    finally:
        with get_session() as session:
            user = session.get(User, uid)
            if user:
                session.delete(user)
                session.commit()


def test_evaluate_alerts_survives_quote_exception() -> None:
    initialize_database()
    now = datetime.now(UTC)
    uid = f"alert-err-{uuid.uuid4()}"
    aid = f"alert-qerr-{uuid.uuid4()}"
    with get_session() as session:
        session.add(User(id=uid, email=f"{uid}@test.local", email_verified=True, created_at=now, updated_at=now))
        session.flush()
        session.add(Alert(id=aid, user_id=uid, symbol="FAIL.NS", rule="price_above", threshold=100.0, active=True, cooldown_minutes=60, created_at=now))
        session.commit()

    fake_market = MagicMock()
    fake_market.quote.side_effect = RuntimeError("upstream down")

    try:
        results = run_once(fake_market)
        matching = [r for r in results if r["alert_id"] == aid]
        assert matching and matching[0]["status"] == "quote_error"
    finally:
        with get_session() as session:
            user = session.get(User, uid)
            if user:
                session.delete(user)
                session.commit()
