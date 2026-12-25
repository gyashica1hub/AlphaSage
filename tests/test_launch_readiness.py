"""Tests for launch-readiness endpoints, validation metrics, and rate limiting."""

from fastapi.testclient import TestClient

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


def test_admin_summary_fails_closed_and_guards_token(monkeypatch) -> None:
    from api.main import app

    client = TestClient(app)
    monkeypatch.delenv("ADMIN_METRICS_TOKEN", raising=False)
    assert client.get("/api/admin/validation-summary").status_code == 503

    monkeypatch.setenv("ADMIN_METRICS_TOKEN", "test-admin-token")
    assert client.get("/api/admin/validation-summary").status_code == 401
    assert (
        client.get("/api/admin/validation-summary", headers={"X-Admin-Token": "wrong"}).status_code
        == 401
    )
    ok = client.get(
        "/api/admin/validation-summary", headers={"X-Admin-Token": "test-admin-token"}
    )
    assert ok.status_code == 200
    assert "counts" in ok.json()


def test_demo_open_beacon_disabled_by_default(monkeypatch) -> None:
    monkeypatch.delenv("TRACK_DEMO_OPENS", raising=False)
    from api.main import app

    client = TestClient(app)
    res = client.post("/api/metrics/demo-open")
    assert res.status_code == 200
    assert res.json() == {"tracked": False}
