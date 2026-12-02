"""
auth_routes.py — NEXORA AI Flask Blueprint
REST API endpoints for authentication and first-time setup.
"""
import logging
import os
import threading
from pathlib import Path

from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity

from security.auth import (
    is_setup_complete,
    setup_credentials,
    set_voice_sample_path,
    verify_hardware_fingerprint,
    verify_pin,
    get_failed_attempts,
    reset_failed_attempts,
    record_failed_attempt,
    MAX_ATTEMPTS,
)
from security.time_password import (
    is_time_password_enabled,
    verify_time_password,
    handle_time_password_failure,
    get_time_password_telemetry,
    get_app_timezone,
)
from security.voice import enroll_voice, verify_voice
from security.intruder import activate_intruder_protocol
from security import cloud_sync
from security.supabase_client import get_client as get_cloud_client, get_owner_id

logger = logging.getLogger(__name__)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

VOICE_SAMPLES_DIR  = os.getenv("VOICE_SAMPLES_DIR",  "./data/voice_samples")
SNAPSHOTS_DIR      = os.getenv("INTRUDER_SNAPSHOTS_DIR", "./data/intruder_snapshots")
INCIDENT_LOG       = os.getenv("INCIDENT_LOG", "./data/incidents.log")


# ─── Health ───────────────────────────────────────────────────────────────────

@auth_bp.get("/status")
def status():
    """Quick health/status check — returns setup state + cloud sync status."""
    cloud_ok = get_cloud_client() is not None
    return jsonify({
        "nexora": "online",
        "jarvis": "online",
        "setup_complete": is_setup_complete(),
        "failed_attempts": get_failed_attempts(),
        "max_attempts": MAX_ATTEMPTS,
        "cloud_sync": cloud_ok,
        "cloud_owner_bound": bool(get_owner_id()),
        "time_password_enabled": is_time_password_enabled(),
        "app_timezone": get_app_timezone(),
    })


@auth_bp.get("/cloud/status")
def cloud_status():
    """Detailed cloud-sync diagnostic for the web HUD."""
    sb = get_cloud_client()
    if sb is None:
        return jsonify({
            "connected": False,
            "reason": "Service-role key missing or JARVIS_CLOUD_SYNC=false",
        }), 200
    owner_id = get_owner_id()
    locked = cloud_sync.is_account_locked() if owner_id else None
    return jsonify({
        "connected": True,
        "owner_id_bound": bool(owner_id),
        "account_locked": locked,
    }), 200


# ─── Setup ────────────────────────────────────────────────────────────────────

@auth_bp.post("/setup")
def setup():
    """
    First-time setup endpoint.
    Body: { "pin": "1234" }

    Step 1 of 2: Records hardware fingerprint + hashed PIN.
    After this call, POST /api/auth/setup/voice to record voice sample.
    """
    data = request.get_json(silent=True) or {}
    pin  = data.get("pin", "").strip()

    if not pin or len(pin) < 4:
        return jsonify({"error": "PIN must be at least 4 characters."}), 400

    try:
        result = setup_credentials(pin)
        return jsonify({
            "message": "Step 1 complete. Hardware fingerprint recorded and PIN hashed.",
            "fingerprint_preview": result["fingerprint"][:16] + "...",
        }), 200
    except Exception as e:
        logger.error("Setup error: %s", e)
        return jsonify({"error": str(e)}), 500


@auth_bp.post("/setup/voice")
def setup_voice():
    """
    Step 2 of setup: Record the owner's voice sample.
    No body required. JARVIS will capture audio from the default microphone for 4 seconds.
    """
    try:
        npy_path = enroll_voice(VOICE_SAMPLES_DIR)
        set_voice_sample_path(npy_path)
        return jsonify({
            "message": "Voice sample enrolled successfully. Setup complete.",
            "voice_sample": os.path.basename(npy_path),
        }), 200
    except Exception as e:
        logger.error("Voice enrollment error: %s", e)
        return jsonify({"error": str(e)}), 500


@auth_bp.delete("/setup")
def reset_setup_route():
    """Factory reset the NEXORA AI credentials to allow a new setup."""
    from security.auth import reset_setup
    try:
        reset_setup()
        return jsonify({"message": "NEXORA AI credentials have been reset."}), 200
    except Exception as e:
        logger.error("Reset error: %s", e)
        return jsonify({"error": str(e)}), 500


# ─── Login ────────────────────────────────────────────────────────────────────

@auth_bp.post("/login")
def login():
    """
    Authentication login.
    Supports:
      A) Time-password-only mode (default HUD): Body { "time_password": "DDHHMM" }
      B) Multi-factor mode (when "pin" is provided): Hardware + PIN + DDHHMM + Voice
    """
    data = request.get_json(silent=True) or {}
    pin  = (data.get("pin") or "").strip()
    time_pwd = (data.get("time_password") or data.get("timePassword") or "").strip()
    client_ip = request.remote_addr or "unknown"

    # ── Mode A: Day & Time-Based Password Only (when PIN is omitted) ──
    if not pin:
        if not time_pwd:
            return jsonify({
                "error": "Time-based password (DDHHMM) is required.",
                "code": "TIME_PASSWORD_REQUIRED",
            }), 400

        if not verify_time_password(time_pwd):
            return _reject_invalid_time_password(client_ip)

        reset_failed_attempts()
        cloud_sync.log_auth_attempt(
            attempt_type="time_password",
            result="success",
            confidence=100,
            failure_reason=None,
            ip_address=client_ip,
        )
        token = create_access_token(identity="owner")
        cloud_session_id = cloud_sync.open_session(
            login_method="time_password",
            auth_score=100,
            ip_address=client_ip,
            jwt_token=token,
        )
        cloud_sync.bump_owner_login()
        cloud_sync.log_audit(
            event_type="LOCAL_LOGIN_SUCCESS",
            actor="owner",
            description="Owner authenticated via Python backend (DDHHMM time-based password).",
            severity="info",
        )
        logger.info("Login successful (time-password only) — JWT issued")
        return jsonify({
            "message": "NEXORA AI online. Welcome, sir.",
            "token": token,
            "auth_mode": "time_password",
            "cloud_session_id": cloud_session_id,
        }), 200

    # ── Mode B: Full Multi-Factor Pipeline (when PIN is supplied) ──
    if not is_setup_complete():
        return jsonify({"error": "NEXORA AI not configured. Run setup first."}), 400

    # ── 1. Hardware Check ──
    if not verify_hardware_fingerprint():
        return jsonify({
            "error": "HARDWARE MISMATCH. This is not the authorized machine.",
            "code": "HARDWARE_MISMATCH",
        }), 403

    # ── 2. PIN Verification ──
    try:
        pin_ok = verify_pin(pin)
    except RuntimeError as lockdown_exc:
        # 3 failed attempts — trigger intruder protocol in background
        client_ip = request.remote_addr or "unknown"
        _trigger_intruder_protocol(details=f"IP={client_ip}")
        return jsonify({
            "error": "LOCKDOWN INITIATED. Intruder protocol activated.",
            "code": "INTRUDER_LOCKDOWN",
        }), 403

    if not pin_ok:
        remaining = MAX_ATTEMPTS - get_failed_attempts()
        return jsonify({
            "error": "Incorrect PIN.",
            "code": "PIN_INVALID",
            "remaining_attempts": remaining,
        }), 401

    # ── 3. Time-Based Password (DDHHMM) Verification ──
    if is_time_password_enabled():
        time_pwd = (data.get("time_password") or data.get("timePassword") or "").strip()
        client_ip = request.remote_addr or "unknown"
        if not time_pwd:
            return jsonify({
                "error": "Time-based password (DDHHMM) is required.",
                "code": "TIME_PASSWORD_REQUIRED",
            }), 400

        if not verify_time_password(time_pwd):
            return _reject_invalid_time_password(client_ip)

        cloud_sync.log_auth_attempt(
            attempt_type="time_password",
            result="success",
            confidence=100,
            failure_reason=None,
            ip_address=client_ip,
        )

    # ── 4. Voice Verification ──
    from security.auth import _load_config
    config          = _load_config()
    voice_ref_path  = config.get("voice_sample_path")

    if not voice_ref_path:
        return jsonify({"error": "No voice sample enrolled. Run /api/auth/setup/voice."}), 400

    voice_match, score = verify_voice(voice_ref_path)
    cloud_sync.log_auth_attempt(
        attempt_type="voice",
        result="success" if voice_match else "fail",
        confidence=int(round(score * 100)) if score else 0,
        failure_reason=None if voice_match else "voice_similarity_below_threshold",
        ip_address=request.remote_addr,
    )
    if not voice_match:
        return jsonify({
            "error": "Voice fingerprint mismatch.",
            "code": "VOICE_MISMATCH",
            "remaining_attempts": MAX_ATTEMPTS,
            "similarity": round(score, 4),
            "threshold": 0.95,
        }), 401

    # ── 4. Issue JWT Token + open cloud session ──
    reset_failed_attempts()
    token = create_access_token(identity="owner")

    # Mirror to Lovable Cloud: open session, bump owner counters, audit.
    auth_score = min(100, int(round(score * 100)) + 30)  # voice + pin combined
    cloud_session_id = cloud_sync.open_session(
        login_method="multi",
        auth_score=auth_score,
        ip_address=request.remote_addr,
        jwt_token=token,
    )
    cloud_sync.bump_owner_login()
    cloud_sync.log_audit(
        event_type="LOCAL_LOGIN_SUCCESS",
        actor="owner",
        description=f"Owner authenticated via Python backend (PIN+voice, score={score:.3f}).",
        severity="info",
    )

    logger.info("Login successful — JWT issued (score=%.4f)", score)
    return jsonify({
        "message": "NEXORA AI online. Welcome, sir.",
        "token": token,
        "voice_similarity": round(score, 4),
        "cloud_session_id": cloud_session_id,
    }), 200


# ─── Logout ──────────────────────────────────────────────────────────────────

@auth_bp.post("/logout")
@jwt_required()
def logout():
    """Close the cloud session if a session_id was returned at login."""
    body = request.get_json(silent=True) or {}
    session_id = body.get("cloud_session_id")
    if session_id:
        cloud_sync.close_session(session_id, reason="user_logout")
    cloud_sync.log_audit(
        event_type="LOCAL_LOGOUT",
        actor="owner",
        description="Owner logged out from Python backend.",
        severity="info",
    )
    return jsonify({"message": "Session closed."}), 200


# ─── Security Dashboard Telemetry ─────────────────────────────────────────────

@auth_bp.get("/security/monitoring")
def security_monitoring():
    """
    Telemetry endpoint for the Security Dashboard.
    Exposes time-based auth status, recent failed attempts, IP addresses,
    and alert delivery status WITHOUT exposing passwords or SMTP credentials.
    """
    telemetry = get_time_password_telemetry()
    telemetry.update({
        "failed_attempts": get_failed_attempts(),
        "max_attempts": MAX_ATTEMPTS,
        "intruder_locked": get_failed_attempts() >= MAX_ATTEMPTS,
    })
    return jsonify(telemetry), 200


# ─── Protected Example ────────────────────────────────────────────────────────

@auth_bp.get("/me")
@jwt_required()
def me():
    """Protected route — verifies JWT is valid."""
    identity = get_jwt_identity()
    return jsonify({"identity": identity, "status": "authorized"}), 200


# ─── Helpers ──────────────────────────────────────────────────────────────────

def _reject_invalid_time_password(client_ip: str):
    """Log failure, dispatch alert email, increment attempt counter, and return 401 or 403."""
    handle_time_password_failure(
        client_ip=client_ip,
        snapshots_dir=SNAPSHOTS_DIR,
        incident_log_path=INCIDENT_LOG,
    )
    try:
        record_failed_attempt(
            reason="time_password_mismatch_or_expired",
            attempt_type="time_password",
            ip_address=client_ip,
        )
    except RuntimeError:
        _trigger_intruder_protocol(details=f"IP={client_ip}, Reason=TimePasswordLockdown")
        return jsonify({
            "error": "LOCKDOWN INITIATED. Intruder protocol activated.",
            "code": "INTRUDER_LOCKDOWN",
        }), 403

    remaining = MAX_ATTEMPTS - get_failed_attempts()
    return jsonify({
        "error": "Incorrect or expired time-based password.",
        "code": "TIME_PASSWORD_INVALID",
        "remaining_attempts": remaining,
    }), 401


def _trigger_intruder_protocol(details: str) -> None:
    """Fire intruder protocol in a daemon thread so the HTTP response isn't blocked."""
    t = threading.Thread(
        target=activate_intruder_protocol,
        args=(SNAPSHOTS_DIR, INCIDENT_LOG, details),
        daemon=True,
    )
    t.start()
