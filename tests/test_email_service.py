"""Tests for branded boxed-digit HTML OTP email formatting and delivery payloads."""

from unittest.mock import MagicMock, patch

from src.email_service import (
    _build_otp_email_bodies,
    _format_sender,
    send_email_verification_otp,
    send_password_reset_otp,
)


def test_format_sender_adds_alphasage_display_name() -> None:
    assert _format_sender("alphasage.noreply@gmail.com") == "AlphaSage <alphasage.noreply@gmail.com>"
    assert _format_sender("Custom <a@b.com>") == "Custom <a@b.com>"


def test_build_otp_email_bodies_contains_plain_text_and_boxed_digits() -> None:
    text_body, html_body = _build_otp_email_bodies(
        "199771",
        "Verify your identity",
        "Your AlphaSage email verification code is",
        "Use the one-time verification code below to verify your AlphaSage email address.",
    )
    assert "199771" in text_body
    assert "expires in 10 minutes" in text_body
    assert "Verify your identity" in html_body
    for ch in "199771":
        assert f">{ch}</div>" in html_body


def test_build_otp_email_bodies_escapes_html() -> None:
    _, html_body = _build_otp_email_bodies(
        "12<3",
        "Verify <script>",
        "Prefix",
        "Intro <tag>",
    )
    assert "<script>" not in html_body
    assert "&lt;script&gt;" in html_body
    assert "&lt;tag&gt;" in html_body


def test_send_email_verification_otp_smtp_multipart(monkeypatch) -> None:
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
    assert msg["Subject"] == "434603 is your AlphaSage verification code"
    assert msg["From"] == "AlphaSage <alphasage.noreply@gmail.com>"
    assert msg.is_multipart()
    parts = {part.get_content_type(): part.get_content() for part in msg.iter_parts()}
    assert "434603" in parts["text/plain"]
    assert ">4</div>" in parts["text/html"]
    assert ">3</div>" in parts["text/html"]


def test_send_password_reset_otp_resend_includes_html(monkeypatch) -> None:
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
    assert captured["json"]["subject"] == "812345 is your AlphaSage password reset code"
    assert "812345" in captured["json"]["text"]
    assert "Reset your password" in captured["json"]["html"]
    assert ">8</div>" in captured["json"]["html"]
