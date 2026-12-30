"""Tests for launch-readiness endpoints, anonymous feedback privacy, admin auth, and rate limiting."""

import uuid

from fastapi.testclient import TestClient

from src.auth import create_session_token
from src.db.models import FeedbackEntry, User
from src.db.session import get_session
from src.db.sqlite import get_connection, initialize_database
from src.rate_limit import SlidingWindowRateLimiter


def test_sliding_window_rate_limiter_blocks_over_limit() -> None:
    limiter = SlidingWindowRateLimiter()
    allowed1, _ = limiter.check("k", limit=2, window_seconds=60)
    allowed2, _ = limiter.check("k", limit=2, window_seconds=60)
    allowed3, retry_after = limiter.check("k", limit=2, window_seconds=60)
    assert allowed1 is True
    assert allowed2 is True
    assert allowed3 is False
    assert retry_after >= 1


def test_feedback_table_has_no_sender_identity_columns() -> None:
    initialize_database()
    with get_connection() as con:
        columns = {row[1] for row in con.execute("PRAGMA table_info(feedback_entries)").fetchall()}
    assert columns == {"id", "category", "message", "page", "status", "created_at"}
    forbidden = {"user_id", "email", "contact_email", "name", "ip", "ip_address", "session_id"}
    assert not (columns & forbidden)


def test_feedback_submission_is_anonymous_and_status_updates(monkeypatch) -> None:
    from api.main import app

    monkeypatch.setenv("ADMIN_METRICS_TOKEN", "test-admin-token")
    client = TestClient(app)
    res = client.post(
        "/api/feedback",
        json={
            "category": "ux",
            "message": "Sector donut chart filter is super intuitive!",
            "page": "Portfolio",
            "contact_email": "should-be-ignored@example.com",
            "user_id": "should-be-ignored",
        },
    )
    assert res.status_code == 201
    feedback_id = res.json()["id"]

    # Verify stored row contains no email or user_id anywhere in API response
    summary = client.get(
        "/api/admin/validation-summary", headers={"X-Admin-Token": "test-admin-token"}
    )
    assert summary.status_code == 200
    entry = next(f for f in summary.json()["recent_feedback"] if f["id"] == feedback_id)
    assert set(entry.keys()) == {"id", "category", "message", "page", "status", "created_at"}
    assert entry["status"] == "new"

    # Toggle status -> reviewed
    patched = client.patch(
        f"/api/admin/feedback/{feedback_id}",
        headers={"X-Admin-Token": "test-admin-token"},
        json={"status": "reviewed"},
    )
    assert patched.status_code == 200
    assert patched.json()["status"] == "reviewed"

    # Clean up test row
    with get_session() as session:
        row = session.get(FeedbackEntry, feedback_id)
        if row:
            session.delete(row)
            session.commit()


def test_public_config_exposes_no_secrets(monkeypatch) -> None:
    monkeypatch.setenv("ADMIN_METRICS_TOKEN", "super-secret-value")
    monkeypatch.setenv("FEEDBACK_FORM_URL", "https://example.com/feedback")
    from api.main import app

    client = TestClient(app)
    res = client.get("/api/config/public")
    assert res.status_code == 200
    body = res.json()
    assert body["external_feedback_url"] == "https://example.com/feedback"
    assert "super-secret-value" not in str(body)


def test_admin_summary_fails_closed_and_enforces_roles(monkeypatch) -> None:
    from datetime import UTC, datetime
    from api.main import app

    client = TestClient(app)
    monkeypatch.delenv("ADMIN_METRICS_TOKEN", raising=False)
    monkeypatch.delenv("ADMIN_EMAIL", raising=False)
    monkeypatch.delenv("ADMIN_EMAILS", raising=False)
    assert client.get("/api/admin/validation-summary").status_code == 503

    monkeypatch.setenv("ADMIN_METRICS_TOKEN", "test-admin-token")
    monkeypatch.setenv("ADMIN_EMAIL", "owner@alphasage.test")
    monkeypatch.setenv("SESSION_SECRET", "unit-test-session-secret")

    assert client.get("/api/admin/validation-summary").status_code == 401
    assert (
        client.get("/api/admin/validation-summary", headers={"X-Admin-Token": "wrong"}).status_code
        == 401
    )

    now = datetime.now(UTC)
    regular_id = f"reg-{uuid.uuid4()}"
    admin_id = f"adm-{uuid.uuid4()}"
    with get_session() as session:
        session.add(User(id=regular_id, email=f"{regular_id}@test.local", email_verified=True, created_at=now, updated_at=now))
        session.add(User(id=admin_id, email="owner@alphasage.test", email_verified=True, created_at=now, updated_at=now))
        session.commit()
    try:
        reg_cookie = {"alphasage_session": create_session_token(regular_id)}
        adm_cookie = {"alphasage_session": create_session_token(admin_id)}
        assert client.get("/api/admin/validation-summary", cookies=reg_cookie).status_code == 403
        adm_res = client.get("/api/admin/validation-summary", cookies=adm_cookie)
        assert adm_res.status_code == 200
        body = adm_res.json()
        assert body["platform_stats"]["total_users"] >= 2
        assert body["platform_stats"]["verified_users"] >= 2
        assert isinstance(body["users"], list) and len(body["users"]) >= 2
        assert all("password_hash" not in u for u in body["users"])
        assert client.get("/api/admin/validation-summary", headers={"X-Admin-Token": "test-admin-token"}).status_code == 200
    finally:
        with get_session() as session:
            for uid in (regular_id, admin_id):
                u = session.get(User, uid)
                if u:
                    session.delete(u)
            session.commit()


def test_demo_open_beacon_disabled_by_default(monkeypatch) -> None:
    monkeypatch.delenv("TRACK_DEMO_OPENS", raising=False)
    from api.main import app

    client = TestClient(app)
    res = client.post("/api/metrics/demo-open")
    assert res.status_code == 200
    assert res.json() == {"tracked": False}
