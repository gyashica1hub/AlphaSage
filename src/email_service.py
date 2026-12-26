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
    """Clean, minimal, plain-text OTP email in AlphaSage's voice."""
    code = str(otp).strip()
    return (
        "Hello,\n\n"
        f"{action_line}\n\n"
        f"One-time passcode: {code}\n\n"
        "Enter this code in the app to continue. It remains valid for 10 minutes and can only be used once.\n\n"
        "Didn't make this request? No action is needed — your account stays safe.\n\n"
        "— The AlphaSage Team"
    )


def send_password_reset_email(recipient: str, reset_url: str) -> None:
    username = os.getenv("MAIL_USERNAME")
    password = os.getenv("MAIL_PASSWORD")
    sender = _format_sender(os.getenv("MAIL_FROM", username or ""))
    if not username or not password or not sender:
        raise RuntimeError("Mail settings are not configured")

    message = EmailMessage()
    message["Subject"] = "AlphaSage | Reset Your Password"
    message["From"] = sender
    message["To"] = recipient
    message.set_content(
        "Hello,\n\n"
        "We received a request to reset your AlphaSage password.\n\n"
        f"Use this link to set a new password:\n{reset_url}\n\n"
        "This link remains valid for 30 minutes.\n\n"
        "Didn't make this request? No action is needed — your account stays safe.\n\n"
        "— The AlphaSage Team"
    )
    with smtplib.SMTP("smtp.gmail.com", 587, timeout=15) as smtp:
        smtp.starttls()
        smtp.login(username, password)
        smtp.send_message(message)


def send_password_reset_otp(recipient: str, otp: str) -> None:
    send_otp_email(
        recipient,
        otp,
        "AlphaSage | Password Reset Code",
        "We received a request to reset the password for your AlphaSage account.",
    )


def send_email_verification_otp(recipient: str, otp: str) -> None:
    send_otp_email(
        recipient,
        otp,
        "AlphaSage | Verify Your Email",
        "Welcome to AlphaSage — please confirm your email address to activate your workspace.",
    )


def send_password_change_otp(recipient: str, otp: str) -> None:
    send_otp_email(
        recipient,
        otp,
        "AlphaSage | Confirm Password Change",
        "We received a request to update the password on your AlphaSage account.",
    )


def send_account_deletion_otp(recipient: str, otp: str) -> None:
    send_otp_email(
        recipient,
        otp,
        "AlphaSage | Confirm Account Deletion",
        "We received a request to permanently delete your AlphaSage account.",
    )


def send_alert_email(recipient: str, symbol: str, body: str) -> None:
    subject = f"AlphaSage | Price Alert: {symbol}"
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
        "AlphaSage | Password Reset Code",
        "We received a request to reset the password for your AlphaSage account.",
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
