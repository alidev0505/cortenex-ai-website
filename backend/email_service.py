"""
Transactional email notification service for Cortenex AI using Resend HTTPS API.
Never hardcodes API keys, never blocks enquiry persistence, and gracefully skips
when RESEND_API_KEY is not configured.
"""

import os
import json
import html
import logging
import urllib.request
import urllib.error
from typing import Dict, Any

logger = logging.getLogger("cortenex.email_service")

RESEND_API_ENDPOINT = "https://api.resend.com/emails"


def send_enquiry_notification(enquiry: Dict[str, Any]) -> bool:
    """
    Send a transactional notification email to the business inbox when a new
    enquiry is persisted. Runs in FastAPI BackgroundTasks; returns True on
    confirmed Resend acceptance, False otherwise without raising.
    """
    api_key = os.environ.get("RESEND_API_KEY", "").strip()
    if not api_key:
        logger.info("Resend notification skipped: RESEND_API_KEY is not configured.")
        return False

    to_email = os.environ.get("NOTIFY_TO_EMAIL", "hello@cortenexai.com").strip() or "hello@cortenexai.com"
    from_email = os.environ.get("EMAIL_FROM", "Cortenex AI <noreply@cortenexai.com>").strip()

    safe_name = html.escape(str(enquiry.get("name") or "Unknown"))
    safe_email = html.escape(str(enquiry.get("email") or ""))
    safe_company = html.escape(str(enquiry.get("company") or "Not specified"))
    safe_need = html.escape(str(enquiry.get("need") or "Not specified"))
    safe_budget = html.escape(str(enquiry.get("budget") or "Not specified"))
    safe_message = html.escape(str(enquiry.get("message") or "")).replace("\n", "<br>")
    safe_id = html.escape(str(enquiry.get("id") or ""))
    safe_created = html.escape(str(enquiry.get("created_at") or ""))

    subject = f"New Cortenex AI Enquiry: {enquiry.get('name', 'Lead')} ({enquiry.get('need', 'General')})"
    html_body = f"""
    <div style="font-family: Arial, sans-serif; color: #0f172a; max-width: 600px;">
      <h2 style="color: #0284c7; margin-bottom: 12px;">New Website Enquiry</h2>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
        <tr><td style="padding: 6px 0; font-weight: bold;">Name:</td><td>{safe_name}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: bold;">Email:</td><td><a href="mailto:{safe_email}">{safe_email}</a></td></tr>
        <tr><td style="padding: 6px 0; font-weight: bold;">Company:</td><td>{safe_company}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: bold;">Need:</td><td>{safe_need}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: bold;">Budget:</td><td>{safe_budget}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: bold;">Enquiry ID:</td><td>{safe_id}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: bold;">Received:</td><td>{safe_created}</td></tr>
      </table>
      <div style="background: #f8fafc; border-left: 4px solid #0284c7; padding: 12px; border-radius: 4px;">
        <strong>Message:</strong><br/>{safe_message}
      </div>
    </div>
    """.strip()

    text_body = (
        f"New Cortenex AI Enquiry\n"
        f"Name: {enquiry.get('name', '')}\n"
        f"Email: {enquiry.get('email', '')}\n"
        f"Company: {enquiry.get('company') or 'Not specified'}\n"
        f"Need: {enquiry.get('need') or 'Not specified'}\n"
        f"Budget: {enquiry.get('budget') or 'Not specified'}\n"
        f"ID: {enquiry.get('id', '')}\n\n"
        f"Message:\n{enquiry.get('message', '')}\n"
    )

    payload = {
        "from": from_email,
        "to": [to_email],
        "reply_to": str(enquiry.get("email") or to_email),
        "subject": subject[:200],
        "html": html_body,
        "text": text_body,
    }

    req = urllib.request.Request(
        RESEND_API_ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "CortenexAI-Backend/1.0",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            if 200 <= resp.status < 300:
                logger.info("Enquiry notification delivered via Resend (enquiry_id=%s).", enquiry.get("id"))
                return True
            logger.warning("Resend returned unexpected status %s for enquiry_id=%s.", resp.status, enquiry.get("id"))
            return False
    except urllib.error.HTTPError as exc:
        logger.warning("Resend HTTP error %s for enquiry_id=%s.", exc.code, enquiry.get("id"))
        return False
    except Exception as exc:
        logger.warning("Resend notification failed for enquiry_id=%s: %s", enquiry.get("id"), type(exc).__name__)
        return False

