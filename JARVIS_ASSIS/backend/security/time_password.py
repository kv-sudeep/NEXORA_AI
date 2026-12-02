"""
time_password.py — NEXORA AI Time-Based Password & Security Alert Engine
Implements:
  1. Synchronized DDHHMM time-based password generation and validation.
  2. Automatic administrator email security alerts on failed/expired attempts.
  3. Notification rate limiting to prevent email flooding.
  4. Real-time telemetry and incident auditing.
"""
from __future__ import annotations

import collections
import datetime
import logging
import os
import smtplib
import threading
import time
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path
from typing import Any, Deque, Dict, List, Optional
from zoneinfo import ZoneInfo

logger = logging.getLogger(__name__)

# Default configuration constants
DEFAULT_TIMEZONE = "Asia/Kolkata"
DEFAULT_ALERT_EMAIL = "sudeep.kv.deep@gmail.com"
RATE_LIMIT_WINDOW_SECONDS = 30.0  # Minimum seconds between outgoing alert emails
MAX_HISTORY_ENTRIES = 50

# State management for rate limiting and telemetry
_state_lock = threading.Lock()
_last_email_sent_time: float = 0.0
_last_email_status: str = "none"  # "none" | "sent" | "rate_limited" | "failed" | "smtp_not_configured"
_last_email_timestamp: Optional[str] = None
_last_email_error: Optional[str] = None
_total_failures_count: int = 0
_total_emails_sent_count: int = 0
_recent_failures: Deque[Dict[str, Any]] = collections.deque(maxlen=MAX_HISTORY_ENTRIES)


def reset_time_password_state() -> None:
    """Reset internal state for testing purposes."""
    global _last_email_sent_time, _last_email_status, _last_email_timestamp
    global _last_email_error, _total_failures_count, _total_emails_sent_count
    with _state_lock:
        _last_email_sent_time = 0.0
        _last_email_status = "none"
        _last_email_timestamp = None
        _last_email_error = None
        _total_failures_count = 0
        _total_emails_sent_count = 0
        _recent_failures.clear()


# ── Configuration Helpers ──────────────────────────────────────────────────────

def is_time_password_enabled() -> bool:
    """Return True if time-based password verification is enabled."""
    return os.getenv("AUTH_TIME_PASSWORD_ENABLED", "true").lower() in {"1", "true", "yes", "on"}


def get_app_timezone() -> str:
    """Return the configured server timezone name (default: Asia/Kolkata)."""
    return os.getenv("APP_TIMEZONE", DEFAULT_TIMEZONE).strip() or DEFAULT_TIMEZONE


def get_alert_email_recipient() -> str:
    """Return destination email address for security alert dispatches."""
    return os.getenv("ALERT_EMAIL", DEFAULT_ALERT_EMAIL).strip() or DEFAULT_ALERT_EMAIL


def get_timezone_obj(tz_name: Optional[str] = None) -> datetime.tzinfo:
    """Resolve ZoneInfo for the given or configured timezone name with graceful fallback."""
    target_tz = (tz_name or get_app_timezone()).strip()
    try:
        return ZoneInfo(target_tz)
    except Exception as e:
        logger.warning("Failed to resolve ZoneInfo for '%s' (%s). Falling back to UTC+05:30.", target_tz, e)
        # Indian Standard Time fallback offset (+05:30)
        return datetime.timezone(datetime.timedelta(hours=5, minutes=30), name="IST")


# ── Password Generation & Verification ────────────────────────────────────────

def generate_time_password(
    dt: Optional[datetime.datetime] = None,
    tz_name: Optional[str] = None,
) -> str:
    """
    Generate the 6-digit DDHHMM time password for the current minute.

    Format:
      - DD: Day of the month (01-31)
      - HH: Hour in 24-hour format (00-23)
      - MM: Minute (00-59)
    """
    tz = get_timezone_obj(tz_name)
    if dt is None:
        target_dt = datetime.datetime.now(tz)
    else:
        if dt.tzinfo is None:
            target_dt = dt.replace(tzinfo=tz)
        else:
            target_dt = dt.astimezone(tz)

    return target_dt.strftime("%d%H%M")


def verify_time_password(
    submitted_password: str,
    dt: Optional[datetime.datetime] = None,
    tz_name: Optional[str] = None,
) -> bool:
    """
    Validate a user-submitted time password against the expected DDHHMM value.
    Rejects empty, non-digit, incorrect, or expired values.
    Does not log or expose the expected or entered password.
    """
    if not is_time_password_enabled():
        return True

    if not isinstance(submitted_password, str):
        return False

    cleaned = submitted_password.strip()
    if len(cleaned) != 6 or not cleaned.isdigit():
        return False

    expected = generate_time_password(dt=dt, tz_name=tz_name)
    # Constant-time comparison to prevent timing side channels
    import hmac
    return hmac.compare_digest(cleaned, expected)


# ── Email Alert Generation & Rate Limiting ────────────────────────────────────

def format_alert_templates(client_ip: str, now_dt: datetime.datetime) -> tuple[str, str]:
    """
    Construct plain text and HTML alert templates adhering strictly
    to the required security alert specification.
    """
    date_str = now_dt.strftime("%Y-%m-%d")
    time_str = now_dt.strftime("%H:%M:%S")
    tz_label = get_app_timezone()

    plain_text = f"""🚨 NEXORA AI SECURITY ALERT

Dear Administrator,

An unauthorized authentication attempt has been detected on your NEXORA AI system.

SECURITY INCIDENT DETAILS:

- System: NEXORA AI
- Event: Incorrect or expired time-based password
- Date: {date_str}
- Time: {time_str}
- Timezone: {tz_label}
- IP Address: {client_ip}
- Authentication Status: ACCESS DENIED
- Security Status: UNAUTHORIZED ACCESS ATTEMPT

WARNING:

Someone may be attempting to access your NEXORA AI system without authorization.

Please investigate this security incident immediately.

Regards,
NEXORA AI Security System"""

    html_content = f"""<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>NEXORA AI Security Alert</title>
</head>
<body style="margin:0;padding:24px;background-color:#050914;font-family:'Courier New',Courier,monospace;color:#00f0ff;">
  <div style="max-width:620px;margin:0 auto;border:1px solid #ff3b30;background-color:#0a1020;padding:24px;border-radius:4px;box-shadow:0 0 25px rgba(255,59,48,0.35);">
    <div style="border-bottom:1px solid #ff3b30;padding-bottom:12px;margin-bottom:16px;">
      <h2 style="color:#ff3b30;margin:0;font-size:20px;letter-spacing:2px;">🚨 NEXORA AI SECURITY ALERT</h2>
      <p style="color:#8892b0;font-size:12px;margin:4px 0 0 0;letter-spacing:1px;">CRITICAL EVENT // ACCESS CONTROL MONITOR</p>
    </div>

    <p style="color:#e6f1ff;font-size:14px;line-height:1.5;">Dear Administrator,</p>
    <p style="color:#ff6b6b;font-size:14px;line-height:1.5;">An unauthorized authentication attempt has been detected on your NEXORA AI system.</p>

    <div style="background-color:#040711;border:1px solid #ff3b3055;padding:16px;border-radius:2px;margin:18px 0;">
      <div style="color:#00f0ff;font-weight:bold;margin-bottom:8px;font-size:13px;letter-spacing:1px;">SECURITY INCIDENT DETAILS:</div>
      <table style="width:100%;font-size:13px;color:#ccd6f6;border-collapse:collapse;">
        <tr><td style="padding:4px 0;width:170px;color:#8892b0;">• System:</td><td style="color:#ffffff;">NEXORA AI</td></tr>
        <tr><td style="padding:4px 0;color:#8892b0;">• Event:</td><td style="color:#ffb86c;">Incorrect or expired time-based password</td></tr>
        <tr><td style="padding:4px 0;color:#8892b0;">• Date:</td><td>{date_str}</td></tr>
        <tr><td style="padding:4px 0;color:#8892b0;">• Time:</td><td>{time_str}</td></tr>
        <tr><td style="padding:4px 0;color:#8892b0;">• Timezone:</td><td>{tz_label}</td></tr>
        <tr><td style="padding:4px 0;color:#8892b0;">• IP Address:</td><td style="color:#ff6b6b;font-weight:bold;">{client_ip}</td></tr>
        <tr><td style="padding:4px 0;color:#8892b0;">• Authentication Status:</td><td style="color:#ff3b30;font-weight:bold;">ACCESS DENIED</td></tr>
        <tr><td style="padding:4px 0;color:#8892b0;">• Security Status:</td><td style="color:#ff3b30;font-weight:bold;">UNAUTHORIZED ACCESS ATTEMPT</td></tr>
      </table>
    </div>

    <div style="border-left:3px solid #ff3b30;padding-left:12px;margin:16px 0;color:#ffb86c;font-size:13px;">
      <strong>WARNING:</strong> Someone may be attempting to access your NEXORA AI system without authorization. Please investigate this security incident immediately.
    </div>

    <div style="margin-top:24px;border-top:1px solid #1a2744;padding-top:12px;font-size:11px;color:#8892b0;">
      Regards,<br/>
      <span style="color:#00f0ff;">NEXORA AI Security System</span>
    </div>
  </div>
</body>
</html>"""

    return plain_text, html_content


def send_time_password_alert_email(
    client_ip: str,
    custom_dt: Optional[datetime.datetime] = None,
    force: bool = False,
) -> Dict[str, Any]:
    """
    Dispatch the security alert email via Gmail SMTP with rate limiting.
    Never exposes entered/expected passwords.
    """
    global _last_email_sent_time, _last_email_status, _last_email_timestamp, _last_email_error
    global _total_failures_count, _total_emails_sent_count

    tz = get_timezone_obj()
    now_dt = custom_dt or datetime.datetime.now(tz)
    now_mono = time.monotonic()
    iso_timestamp = now_dt.isoformat()

    smtp_host = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
    smtp_port = int(os.getenv("SMTP_PORT", "587"))
    smtp_user = os.getenv("SMTP_USER", "").strip()
    smtp_pass = os.getenv("SMTP_PASS", "").strip()
    alert_email = get_alert_email_recipient()

    result: Dict[str, Any] = {
        "sent": False,
        "reason": "unknown",
        "timestamp": iso_timestamp,
        "recipient": alert_email,
        "ip": client_ip,
    }

    with _state_lock:
        _total_failures_count += 1

        # Check rate limiting
        time_since_last = now_mono - _last_email_sent_time
        if not force and _last_email_sent_time > 0 and time_since_last < RATE_LIMIT_WINDOW_SECONDS:
            logger.warning(
                "Security alert email rate-limited (%.1fs < %.1fs window). IP: %s",
                time_since_last, RATE_LIMIT_WINDOW_SECONDS, client_ip
            )
            _last_email_status = "rate_limited"
            result["reason"] = "rate_limited"
            _record_failure_history(client_ip, iso_timestamp, alert_sent=False, alert_status="rate_limited")
            return result

        if not all([smtp_user, smtp_pass, alert_email]):
            logger.warning("SMTP credentials not fully configured in environment — skipping alert email dispatch.")
            _last_email_status = "smtp_not_configured"
            result["reason"] = "smtp_not_configured"
            _record_failure_history(client_ip, iso_timestamp, alert_sent=False, alert_status="smtp_not_configured")
            return result

    # Prepare MIME Message
    plain_text, html_content = format_alert_templates(client_ip, now_dt)
    msg = MIMEMultipart("alternative")
    msg["Subject"] = "🚨 SECURITY ALERT – NEXORA IS IN DANGER!"
    msg["From"] = smtp_user
    msg["To"] = alert_email
    msg.attach(MIMEText(plain_text, "plain", "utf-8"))
    msg.attach(MIMEText(html_content, "html", "utf-8"))

    # Attempt SMTP transmission
    try:
        with smtplib.SMTP(smtp_host, smtp_port, timeout=12) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(smtp_user, smtp_pass)
            server.sendmail(smtp_user, alert_email, msg.as_string())

        with _state_lock:
            _last_email_sent_time = time.monotonic()
            _last_email_status = "sent"
            _last_email_timestamp = iso_timestamp
            _last_email_error = None
            _total_emails_sent_count += 1
            _record_failure_history(client_ip, iso_timestamp, alert_sent=True, alert_status="sent")

        logger.warning("Security alert email successfully dispatched to %s for IP %s", alert_email, client_ip)
        result["sent"] = True
        result["reason"] = "delivered"
        return result

    except Exception as exc:
        err_msg = str(exc)
        logger.error("Failed to send security alert email: %s", err_msg)
        with _state_lock:
            _last_email_status = "failed"
            _last_email_error = err_msg
            _record_failure_history(client_ip, iso_timestamp, alert_sent=False, alert_status=f"failed: {err_msg}")

        result["sent"] = False
        result["reason"] = "smtp_error"
        result["error"] = err_msg
        return result


def _record_failure_history(ip: str, timestamp_str: str, alert_sent: bool, alert_status: str) -> None:
    """Record incident metadata into in-memory queue for dashboard telemetry."""
    _recent_failures.appendleft({
        "timestamp": timestamp_str,
        "ip": ip,
        "reason": "Incorrect or expired time-based password",
        "alert_sent": alert_sent,
        "alert_status": alert_status,
    })


# ── Incident Logging & Master Handler ─────────────────────────────────────────

def handle_time_password_failure(
    client_ip: str,
    snapshots_dir: Optional[str] = None,
    incident_log_path: Optional[str] = None,
    custom_dt: Optional[datetime.datetime] = None,
    run_async: bool = True,
) -> Dict[str, Any]:
    """
    Handle a failed time-password attempt:
      1. Logs to incidents.log.
      2. Logs to Supabase Cloud audit & auth_attempts (fail-soft).
      3. Dispatches the security alert email with rate limiting.
    """
    from security import cloud_sync

    # Record local incident log
    log_file = incident_log_path or os.getenv("INCIDENT_LOG", "./data/incidents.log")
    try:
        from security.intruder import log_incident
        log_incident(
            log_path=log_file,
            snapshot_path=None,
            details=f"Time-based password verification failed from IP={client_ip}",
        )
    except Exception as e:
        logger.warning("Could not write to incident log: %s", e)

    # Cloud audit logging
    try:
        cloud_sync.log_auth_attempt(
            attempt_type="time_password",
            result="fail",
            confidence=0,
            failure_reason="time_password_mismatch_or_expired",
            ip_address=client_ip,
        )
        cloud_sync.log_audit(
            event_type="TIME_PASSWORD_FAILED",
            actor="intruder",
            description=f"Time-based password rejected from IP={client_ip}",
            severity="warning",
        )
    except Exception as e:
        logger.warning("Cloud logging failed: %s", e)

    # Email alert dispatch
    if run_async:
        email_thread = threading.Thread(
            target=send_time_password_alert_email,
            args=(client_ip, custom_dt),
            daemon=True,
        )
        email_thread.start()
        return {"dispatched_async": True}
    else:
        return send_time_password_alert_email(client_ip, custom_dt)


def get_time_password_telemetry() -> Dict[str, Any]:
    """
    Return sanitized status and telemetry data for the Security Command Dashboard.
    Never exposes generated passwords, PINs, or SMTP secrets.
    """
    with _state_lock:
        tz = get_app_timezone()
        recipient = get_alert_email_recipient()
        return {
            "time_password_enabled": is_time_password_enabled(),
            "timezone": tz,
            "app_timezone": tz,
            "total_failures_count": _total_failures_count,
            "total_failed_time_passwords": _total_failures_count,
            "total_emails_sent_count": _total_emails_sent_count,
            "last_email_status": _last_email_status,
            "last_email_timestamp": _last_email_timestamp,
            "last_email_error": _last_email_error,
            "alert_recipient": recipient,
            "smtp_configured": bool(os.getenv("SMTP_USER") and os.getenv("SMTP_PASS")),
            "last_alert_delivery": {
                "status": _last_email_status,
                "timestamp": _last_email_timestamp,
                "recipient": recipient,
                "error": _last_email_error,
            } if _last_email_status != "none" else None,
            "recent_failures": list(_recent_failures),
            "recent_failed_attempts": list(_recent_failures),
        }
