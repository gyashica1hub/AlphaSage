"""SMTP and Resend email delivery for authentication messages and alerts."""

import html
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


def _build_otp_email_bodies(otp: str, title: str, message_prefix: str, intro_line: str) -> tuple[str, str]:
    """Build clean plain-text (Gmail/iOS AutoFill friendly) and boxed-digit HTML OTP email bodies."""
    safe_otp = html.escape(str(otp).strip())
    safe_title = html.escape(title)
    safe_intro = html.escape(intro_line)

    text_body = (
        f"{message_prefix}: {str(otp).strip()}\n"
        f"Verification code: {str(otp).strip()}\n\n"
        "This code expires in 10 minutes.\n"
        "If you did not request this code, you can safely ignore this email."
    )

    digit_cells = "".join(
        f'<td style="padding:0 4px;">'
        f'<div style="width:42px;height:52px;line-height:52px;text-align:center;'
        f'background:#ffffff;border:1px solid #d7e2f0;border-radius:10px;'
        f'font-family:\'SFMono-Regular\',Consolas,\'Liberation Mono\',Menlo,monospace;'
        f'font-size:24px;font-weight:700;color:#0c1728;'
        f'box-shadow:0 1px 2px rgba(12,23,40,0.06);">{html.escape(ch)}</div>'
        f"</td>"
        for ch in str(otp).strip()
    )

    html_body = f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>{safe_title}</title>
  </head>
  <body style="margin:0;padding:0;background:#f4f7fc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0c1728;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">Your verification code is: {safe_otp}. Valid for 10 minutes.</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f4f7fc;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;background:#ffffff;border:1px solid #e2eaf4;border-radius:18px;overflow:hidden;box-shadow:0 10px 30px rgba(12,23,40,0.06);">
            <tr>
              <td style="height:4px;background:linear-gradient(90deg,#58b9ff,#7c6bff,#36e59c);font-size:0;line-height:0;">&nbsp;</td>
            </tr>
            <tr>
              <td style="padding:28px 32px 8px;">
                <div style="font-size:16px;font-weight:800;letter-spacing:-0.3px;color:#0c1728;">AlphaSage</div>
                <div style="margin-top:2px;font-size:10px;letter-spacing:1.4px;text-transform:uppercase;color:#60728b;">Investment Intelligence</div>
                <h1 style="margin:22px 0 8px;font-size:22px;font-weight:700;letter-spacing:-0.4px;color:#0c1728;">{safe_title}</h1>
                <p style="margin:0;font-size:14px;line-height:1.55;color:#324663;">{safe_intro}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f0f5fc;border:1px solid #d9e5f5;border-radius:14px;">
                  <tr>
                    <td style="padding:22px 16px;" align="center">
                      <div style="font-size:12px;font-weight:600;color:#4f6482;margin-bottom:14px;">Your verification code is: <strong style="color:#0c1728;">{safe_otp}</strong></div>
                      <table role="presentation" cellspacing="0" cellpadding="0" border="0" align="center">
                        <tr>{digit_cells}</tr>
                      </table>
                      <div style="margin-top:14px;font-size:11.5px;color:#60728b;">Valid for 10 minutes</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:6px 32px 28px;">
                <p style="margin:0;font-size:12.5px;line-height:1.55;color:#60728b;">
                  Never share this code with anyone. If you did not request it, you can safely ignore this email.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:14px 32px;background:#f8fafd;border-top:1px solid #e6edf7;font-size:11px;color:#7f91a9;">
                Sent by AlphaSage &bull; Automated security message
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>"""

    return text_body, html_body


def send_password_reset_email(recipient: str, reset_url: str) -> None:
    username = os.getenv("MAIL_USERNAME")
    password = os.getenv("MAIL_PASSWORD")
    sender = _format_sender(os.getenv("MAIL_FROM", username or ""))
    if not username or not password or not sender:
        raise RuntimeError("Mail settings are not configured")

    message = EmailMessage()
    message["Subject"] = "Reset your AlphaSage password"
    message["From"] = sender
    message["To"] = recipient
    message.set_content(
        "We received a request to reset your AlphaSage password.\n\n"
        f"Reset your password here: {reset_url}\n\n"
        "This link expires in 30 minutes. If you did not request this, ignore this email."
    )
    with smtplib.SMTP("smtp.gmail.com", 587, timeout=15) as smtp:
        smtp.starttls()
        smtp.login(username, password)
        smtp.send_message(message)


def send_password_reset_otp(recipient: str, otp: str) -> None:
    send_otp_email(
        recipient,
        otp,
        f"{str(otp).strip()} is your AlphaSage password reset code",
        "Your AlphaSage password reset verification code is",
    )


def send_email_verification_otp(recipient: str, otp: str) -> None:
    send_otp_email(
        recipient,
        otp,
        f"{str(otp).strip()} is your AlphaSage verification code",
        "Your AlphaSage email verification code is",
    )


def send_password_change_otp(recipient: str, otp: str) -> None:
    send_otp_email(
        recipient,
        otp,
        f"{str(otp).strip()} is your AlphaSage password change code",
        "Your AlphaSage password change verification code is",
    )


def send_account_deletion_otp(recipient: str, otp: str) -> None:
    send_otp_email(
        recipient,
        otp,
        f"{str(otp).strip()} is your AlphaSage account deletion code",
        "Your AlphaSage permanent account deletion code is",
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


def send_otp_email(recipient: str, otp: str, subject: str, message_prefix: str) -> None:
    if os.getenv("EMAIL_PROVIDER", "gmail").lower() == "resend":
        send_otp_email_resend(recipient, otp, subject, message_prefix)
        return
    username = os.getenv("MAIL_USERNAME")
    password = os.getenv("MAIL_PASSWORD")
    sender = _format_sender(os.getenv("MAIL_FROM", username or ""))
    if not username or not password or not sender:
        raise RuntimeError("Mail settings are not configured")

    lower_subj = subject.lower()
    if "delet" in lower_subj:
        title = "Confirm account deletion"
        intro_line = (
            "Use the one-time code below to permanently delete your AlphaSage account "
            "and all saved holdings, watchlists, alerts, and research."
        )
    elif "password change" in lower_subj:
        title = "Change your password"
        intro_line = "Use the one-time verification code below to confirm changing your AlphaSage password."
    elif "reset" in lower_subj:
        title = "Reset your password"
        intro_line = "Use the one-time verification code below to reset your AlphaSage password."
    else:
        title = "Verify your identity"
        intro_line = "Use the one-time verification code below to verify your AlphaSage email address."
    text_body, html_body = _build_otp_email_bodies(otp, title, message_prefix, intro_line)

    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = sender
    message["To"] = recipient
    message.set_content(text_body)
    message.add_alternative(html_body, subtype="html")
    with smtplib.SMTP("smtp.gmail.com", 587, timeout=15) as smtp:
        smtp.starttls()
        smtp.login(username, password)
        smtp.send_message(message)


def send_password_reset_otp_resend(recipient: str, otp: str) -> None:
    send_otp_email_resend(
        recipient,
        otp,
        f"{str(otp).strip()} is your AlphaSage password reset code",
        "Your AlphaSage password reset verification code is",
    )


def send_otp_email_resend(recipient: str, otp: str, subject: str, message_prefix: str) -> None:
    api_key = os.getenv("RESEND_API_KEY")
    sender = _format_sender(os.getenv("MAIL_FROM", "onboarding@resend.dev"))
    if not api_key:
        raise RuntimeError("RESEND_API_KEY is not configured")

    lower_subj = subject.lower()
    if "delet" in lower_subj:
        title = "Confirm account deletion"
        intro_line = (
            "Use the one-time code below to permanently delete your AlphaSage account "
            "and all saved holdings, watchlists, alerts, and research."
        )
    elif "password change" in lower_subj:
        title = "Change your password"
        intro_line = "Use the one-time verification code below to confirm changing your AlphaSage password."
    elif "reset" in lower_subj:
        title = "Reset your password"
        intro_line = "Use the one-time verification code below to reset your AlphaSage password."
    else:
        title = "Verify your identity"
        intro_line = "Use the one-time verification code below to verify your AlphaSage email address."
    text_body, html_body = _build_otp_email_bodies(otp, title, message_prefix, intro_line)

    response = requests.post(
        "https://api.resend.com/emails",
        headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
        json={
            "from": sender,
            "to": [recipient],
            "subject": subject,
            "text": text_body,
            "html": html_body,
        },
        timeout=15,
    )
    response.raise_for_status()
