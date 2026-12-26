"""Evaluate persisted alerts and record notification delivery outcomes."""

from datetime import UTC, datetime, timedelta
import logging
import uuid

from src.alert_rules import is_triggered
from src.db.models import Alert, AlertDelivery, User
from src.email_service import send_alert_email

logger = logging.getLogger(__name__)


def _as_utc(dt: datetime | None) -> datetime | None:
    """Normalize naive datetimes returned by SQLite to timezone-aware UTC."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=UTC)
    return dt.astimezone(UTC)


def evaluate_alerts(session, market_data, send_email: bool = True) -> list[dict]:
    now = datetime.now(UTC)
    results = []
    for alert in session.query(Alert).filter(Alert.active.is_(True)).all():
        user = session.get(User, alert.user_id)
        if user is None:
            continue
        try:
            quote = market_data.quote(alert.symbol)
        except Exception:
            logger.exception("alert_quote_fetch_failed", extra={"alert_id": alert.id, "symbol": alert.symbol})
            results.append({"alert_id": alert.id, "symbol": alert.symbol, "status": "quote_error"})
            continue
        if not is_triggered(alert.rule, alert.threshold, quote):
            continue
        last_triggered = _as_utc(alert.last_triggered_at)
        if last_triggered and now - last_triggered < timedelta(minutes=alert.cooldown_minutes):
            results.append({"alert_id": alert.id, "symbol": alert.symbol, "status": "cooldown"})
            continue
        value = quote.get("price") if alert.rule.startswith("price_") else quote.get("change_pct")
        rule_label = alert.rule.replace("_", " ")
        message = (
            f"Hello,\n\n"
            f"Your AlphaSage price alert for {alert.symbol} was triggered.\n\n"
            f"Rule: {rule_label} {alert.threshold}\n"
            f"Current value: {value}\n\n"
            f"For educational & portfolio research purposes only — not SEBI-registered investment advice.\n\n"
            f"— The AlphaSage Team"
        )
        status = "skipped"
        error = None
        if send_email:
            try:
                send_alert_email(user.email, alert.symbol, message)
                status = "sent"
            except Exception as delivery_error:
                status = "failed"
                error = str(delivery_error)
                logger.exception("alert_delivery_failed", extra={"alert_id": alert.id, "symbol": alert.symbol})
        else:
            status = "evaluated"
        alert.last_triggered_at = now
        session.add(
            AlertDelivery(
                id=str(uuid.uuid4()),
                alert_id=alert.id,
                user_id=user.id,
                channel="email",
                status=status,
                message=f"{alert.symbol}: {rule_label} {alert.threshold}. Current value: {value}.",
                error=error,
                created_at=now,
            )
        )
        results.append({"alert_id": alert.id, "symbol": alert.symbol, "status": status, "message": message})
    session.commit()
    return results
