"""End-to-end tests for OTP-verified password change and permanent account deletion."""

import os
from unittest.mock import patch

from fastapi.testclient import TestClient

from api.main import app
from src.auth import create_user, find_user_by_email, verify_password
from src.db.session import get_session
from src.db.sqlite import initialize_database
from src.db.models import User
from src.rate_limit import rate_limiter


os.environ.setdefault("SESSION_SECRET", "test-session-secret-for-account-actions")
client = TestClient(app)


def _create_and_login(email: str, password: str = "OldPass123!") -> str:
    os.environ.setdefault("SESSION_SECRET", "test-session-secret-for-account-actions")
    if not os.environ.get("SESSION_SECRET"):
        os.environ["SESSION_SECRET"] = "test-session-secret-for-account-actions"
    initialize_database()
    rate_limiter._buckets.clear()
    existing = find_user_by_email(email)
    if existing:
        with get_session() as session:
            row = session.get(User, existing.id)
            if row:
                session.delete(row)
                session.commit()
    user = create_user(email, password, "Test User")
    with get_session() as session:
        row = session.get(User, user.id)
        if row:
            row.email_verified = True
            session.commit()
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200
    return user.id


def test_account_action_endpoints_require_auth() -> None:
    client.cookies.clear()
    assert client.post("/api/account/password/request-otp").status_code == 401
    assert client.post("/api/account/password/confirm", json={"otp": "123456", "new_password": "NewPassword1!"}).status_code == 401
    assert client.post("/api/account/delete/request-otp").status_code == 401
    assert client.post("/api/account/delete/confirm", json={"otp": "123456", "confirmation": "DELETE"}).status_code == 401


def test_password_change_with_otp_and_purpose_isolation() -> None:
    email = "pw-change-test@example.com"
    _create_and_login(email, "OldPass123!")
    sent = {}

    def fake_send_pw(recipient: str, otp: str) -> None:
        sent["recipient"] = recipient
        sent["otp"] = otp

    with patch("api.main.send_password_change_otp", side_effect=fake_send_pw):
        req = client.post("/api/account/password/request-otp")
    assert req.status_code == 200
    assert sent["recipient"] == email
    pw_otp = sent["otp"]
    assert len(pw_otp) == 6 and pw_otp.isdigit()

    # Password-change OTP MUST NOT authorize account deletion.
    cross_resp = client.post("/api/account/delete/confirm", json={"otp": pw_otp, "confirmation": "DELETE"})
    assert cross_resp.status_code == 400

    # Wrong OTP fails cleanly.
    bad_otp = "000000" if pw_otp != "000000" else "111111"
    assert client.post("/api/account/password/confirm", json={"otp": bad_otp, "new_password": "NewPassword1!"}).status_code == 400

    # Valid OTP updates password.
    ok_resp = client.post("/api/account/password/confirm", json={"otp": pw_otp, "new_password": "NewPassword1!"})
    assert ok_resp.status_code == 200

    updated = find_user_by_email(email)
    assert updated is not None
    assert not verify_password("OldPass123!", updated.password_hash or "")
    assert verify_password("NewPassword1!", updated.password_hash or "")

    # OTP is single-use and cannot be replayed.
    assert client.post("/api/account/password/confirm", json={"otp": pw_otp, "new_password": "AnotherPass1!"}).status_code == 400

    # Cleanup
    with get_session() as session:
        row = session.get(User, updated.id)
        if row:
            session.delete(row)
            session.commit()


def test_account_deletion_with_otp_and_confirmation_word() -> None:
    email = "delete-me-test@example.com"
    _create_and_login(email, "DeletePass1!")
    sent = {}

    def fake_send_del(recipient: str, otp: str) -> None:
        sent["recipient"] = recipient
        sent["otp"] = otp

    with patch("api.main.send_account_deletion_otp", side_effect=fake_send_del):
        req = client.post("/api/account/delete/request-otp")
    assert req.status_code == 200
    del_otp = sent["otp"]

    # Delete OTP MUST NOT authorize password change.
    assert client.post("/api/account/password/confirm", json={"otp": del_otp, "new_password": "NewPassword1!"}).status_code == 400

    # Missing DELETE confirmation word fails cleanly without consuming OTP.
    assert client.post("/api/account/delete/confirm", json={"otp": del_otp, "confirmation": "WRONG"}).status_code == 400

    # Valid OTP + DELETE permanently deletes user and clears session.
    resp = client.post("/api/account/delete/confirm", json={"otp": del_otp, "confirmation": "DELETE"})
    assert resp.status_code == 200
    assert resp.json()["status"] == "deleted"
    assert find_user_by_email(email) is None
    assert client.get("/api/auth/me").status_code == 401
