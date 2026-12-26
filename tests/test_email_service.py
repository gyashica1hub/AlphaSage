"""Tests for minimal plain-text OTP email formatting and delivery payloads."""

from unittest.mock import MagicMock, patch

from src.email_service import (
    _build_simple_otp_text,
    _format_sender,
    send_account_deletion_otp,
    send_email_verification_otp,
    send_password_reset_otp,
)


def test_format_sender_adds_alphasage_display_name() -> None:
    assert _format_sender("alphasage.noreply@gmail.com") == "AlphaSage <alphasage.noreply@gmail.com>"
    assert _format_sender("Custom <a@b.com>") == "Custom <a@b.com>"


def test_build_simple_otp_text_format() -> None:
    body = _build_simple_otp_text("332046", "You requested to reset your password for AlphaSage.")
    assert body == (
        "Hi,\n\n"
        "You requested to reset your password for AlphaSage.\n\n"
        "Your OTP is: 332046\n\n"
        "This code will expire in 10 minutes. If you did not request this, please ignore this email.\n\n"
        "Regards,\n"
        "AlphaSage"
    )


def test_send_email_verification_otp_smtp_plain_text(monkeypatch) -> None:
    monkeypatch.setenv("EMAIL_PROVIDER", "gmail")
    monkeypatch.setenv("MAIL_USERNAME", "alphasage.noreply@gmail.com")
    monkeypatch.setenv("MAIL_PASSWORD", "app-pass")
    monkeypatch.setenv("MAIL_FROM", "alphasage.noreply@gmail.com")

    sent = []
    mock_smtp = MagicMock()
    mock_smtp.__enter__.return_value = mock_smtp
    mock_smtp.send_message.side_effect = sent.append

    with patch("src.email_service.smtplib.SMTP", return_value=mock_smtp):
        send_email_verification_otp("user@example.com", "434603")

    assert len(sent) == 1
    msg = sent[0]
    assert msg["Subject"] == "Verification code - AlphaSage"
    assert msg["From"] == "AlphaSage <alphasage.noreply@gmail.com>"
    assert not msg.is_multipart()
    assert "Your OTP is: 434603" in msg.get_content()


def test_send_password_reset_otp_resend_plain_text(monkeypatch) -> None:
    monkeypatch.setenv("EMAIL_PROVIDER", "resend")
    monkeypatch.setenv("RESEND_API_KEY", "test-key")
    monkeypatch.setenv("MAIL_FROM", "noreply@alphasage.app")

    captured = {}

    def fake_post(url, headers, json, timeout):
        captured["url"] = url
        captured["json"] = json
        resp = MagicMock()
        resp.raise_for_status.return_value = None
        return resp

    with patch("src.email_service.requests.post", side_effect=fake_post):
        send_password_reset_otp("user@example.com", "812345")

    assert captured["url"] == "https://api.resend.com/emails"
    assert captured["json"]["from"] == "AlphaSage <noreply@alphasage.app>"
    assert captured["json"]["subject"] == "Password reset code - AlphaSage"
    assert "Your OTP is: 812345" in captured["json"]["text"]
    assert "html" not in captured["json"]


def test_send_account_deletion_otp_smtp_plain_text(monkeypatch) -> None:
    monkeypatch.setenv("EMAIL_PROVIDER", "gmail")
    monkeypatch.setenv("MAIL_USERNAME", "alphasage.noreply@gmail.com")
    monkeypatch.setenv("MAIL_PASSWORD", "app-pass")
    monkeypatch.setenv("MAIL_FROM", "alphasage.noreply@gmail.com")

    sent = []
    mock_smtp = MagicMock()
    mock_smtp.__enter__.return_value = mock_smtp
    mock_smtp.send_message.side_effect = sent.append

    with patch("src.email_service.smtplib.SMTP", return_value=mock_smtp):
        send_account_deletion_otp("user@example.com", "009459")

    assert len(sent) == 1
    msg = sent[0]
    assert msg["Subject"] == "Account deletion code - AlphaSage"
    assert "permanently delete your AlphaSage account" in msg.get_content()
    assert "Your OTP is: 009459" in msg.get_content()
