"""SMTP and Resend email delivery for authentication messages and alerts."""

import os
import smtplib
from email.message import EmailMessage
from email.utils import formataddr

import requests


def _format_sender(sender: str) -> str:
    """Display 'AlphaSage' cleanly as the sender name when only an email address is configured."""
    cleaned = sender.strip()
    if "<" in cleaned or not cleaned:
        return cleaned
    return formataddr(("AlphaSage", cleaned))


def _build_simple_otp_text(otp: str, action_line: str) -> str:
    """Minimal, human-readable plain-text OTP email."""
    code = str(otp).strip()
    return (
        "Hi,\n\n"
        f"{action_line}\n\n"
        f"Your OTP is: {code}\n\n"
        "This code will expire in 10 minutes. If you did not request this, please ignore this email.\n\n"
        "Regards,\n"
        "AlphaSage"
    )


def send_password_reset_email(recipient: str, reset_url: str) -> None:
    username = os.getenv("MAIL_USERNAME")
    password = os.getenv("MAIL_PASSWORD")
    sender = _format_sender(os.getenv("MAIL_FROM", username or ""))
    if not username or not password or not sender:
        raise RuntimeError("Mail settings are not configured")

    message = EmailMessage()
    message["Subject"] = "Reset password - AlphaSage"
    message["From"] = sender
    message["To"] = recipient
    message.set_content(
        "Hi,\n\n"
        "You requested to reset your password for AlphaSage.\n\n"
        f"Reset your password here: {reset_url}\n\n"
        "This link will expire in 30 minutes. If you did not request this, please ignore this email.\n\n"
        "Regards,\n"
        "AlphaSage"
    )
    with smtplib.SMTP("smtp.gmail.com", 587, timeout=15) as smtp:
        smtp.starttls()
        smtp.login(username, password)
        smtp.send_message(message)


def send_password_reset_otp(recipient: str, otp: str) -> None:
    send_otp_email(
        recipient,
        otp,
        "Password reset code - AlphaSage",
        "You requested to reset your password for AlphaSage.",
    )


def send_email_verification_otp(recipient: str, otp: str) -> None:
    send_otp_email(
        recipient,
        otp,
        "Verification code - AlphaSage",
        "You requested to verify your email for AlphaSage.",
    )


def send_password_change_otp(recipient: str, otp: str) -> None:
    send_otp_email(
        recipient,
        otp,
        "Password change code - AlphaSage",
        "You requested to change your password for AlphaSage.",
    )


def send_account_deletion_otp(recipient: str, otp: str) -> None:
    send_otp_email(
        recipient,
        otp,
        "Account deletion code - AlphaSage",
        "You requested to permanently delete your AlphaSage account.",
    )


def send_alert_email(recipient: str, symbol: str, body: str) -> None:
    subject = f"AlphaSage alert: {symbol}"
    if os.getenv("EMAIL_PROVIDER", "gmail").lower() == "resend":
        api_key = os.getenv("RESEND_API_KEY")
        sender = _format_sender(os.getenv("MAIL_FROM", "onboarding@resend.dev"))
        if not api_key:
            raise RuntimeError("RESEND_API_KEY is not configured")
        response = requests.post(
            "https://api.resend.com/emails",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={"from": sender, "to": [recipient], "subject": subject, "text": body},
            timeout=15,
        )
        response.raise_for_status()
        return
    username = os.getenv("MAIL_USERNAME")
    password = os.getenv("MAIL_PASSWORD")
    sender = _format_sender(os.getenv("MAIL_FROM", username or ""))
    if not username or not password or not sender:
        raise RuntimeError("Mail settings are not configured")
    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = sender
    message["To"] = recipient
    message.set_content(body)
    with smtplib.SMTP("smtp.gmail.com", 587, timeout=15) as smtp:
        smtp.starttls()
        smtp.login(username, password)
        smtp.send_message(message)


def send_otp_email(recipient: str, otp: str, subject: str, action_line: str) -> None:
    if os.getenv("EMAIL_PROVIDER", "gmail").lower() == "resend":
        send_otp_email_resend(recipient, otp, subject, action_line)
        return
    username = os.getenv("MAIL_USERNAME")
    password = os.getenv("MAIL_PASSWORD")
    sender = _format_sender(os.getenv("MAIL_FROM", username or ""))
    if not username or not password or not sender:
        raise RuntimeError("Mail settings are not configured")

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = sender
    message["To"] = recipient
    message.set_content(_build_simple_otp_text(otp, action_line))
    with smtplib.SMTP("smtp.gmail.com", 587, timeout=15) as smtp:
        smtp.starttls()
        smtp.login(username, password)
        smtp.send_message(message)


def send_password_reset_otp_resend(recipient: str, otp: str) -> None:
    send_otp_email_resend(
        recipient,
        otp,
        "Password reset code - AlphaSage",
        "You requested to reset your password for AlphaSage.",
    )


def send_otp_email_resend(recipient: str, otp: str, subject: str, action_line: str) -> None:
    api_key = os.getenv("RESEND_API_KEY")
    sender = _format_sender(os.getenv("MAIL_FROM", "onboarding@resend.dev"))
    if not api_key:
        raise RuntimeError("RESEND_API_KEY is not configured")

    response = requests.post(
        "https://api.resend.com/emails",
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        json={
            "from": sender,
            "to": [recipient],
            "subject": subject,
            "text": _build_simple_otp_text(otp, action_line),
        },
        timeout=15,
    )
    response.raise_for_status()
