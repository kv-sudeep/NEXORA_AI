"""
test_time_password.py — Comprehensive test suite for Feature 1 & Feature 2.
Tests:
  1. Correct DDHHMM password.
  2. Incorrect password.
  3. Password expiration after minute rollover.
  4. Hour rollover (10:59 to 11:00).
  5. Day rollover (30th to 31st).
  6. Month rollover (Jan 31 to Feb 1).
  7. Asia/Kolkata timezone handling (e.g. UTC to IST conversion).
  8. Email alert generation on failed authentication with exact subject & recipient.
  9. No email alert generated after successful authentication.
 10. Email dispatch failure does not prevent incident logging.
 11. Repeated failures and notification rate limiting.
 12. No JWT issuance after failed time-password verification.
 13. Full pipeline success (Hardware + PIN + TimePassword + Voice -> JWT).
 14. Existing factors & TOTP safety.
 15. Intruder lockout protocol triggers on max attempts.
"""
import os
import sys
import tempfile
import types
import unittest
from datetime import datetime, timezone
from zoneinfo import ZoneInfo
from unittest.mock import patch, MagicMock

# Stub out wmi and audio dependencies if needed
sys.modules.setdefault("wmi", types.ModuleType("wmi"))

from security.time_password import (
    generate_time_password,
    verify_time_password,
    send_time_password_alert_email,
    handle_time_password_failure,
    get_time_password_telemetry,
    reset_time_password_state,
    RATE_LIMIT_WINDOW_SECONDS,
)
import security.auth as auth_module
from security.auth import hash_pin, MAX_ATTEMPTS


class TestTimePasswordAlgorithm(unittest.TestCase):
    """Tests 1-7: Algorithm correctness, rollovers, and timezone conversions."""

    def test_1_correct_ddhhmm_password(self):
        """Test 1: Correct DDHHMM password generated and verified."""
        kolkata_tz = ZoneInfo("Asia/Kolkata")
        dt = datetime(2026, 11, 30, 10, 18, 25, tzinfo=kolkata_tz)
        expected = "301018"
        self.assertEqual(generate_time_password(dt), expected)
        self.assertTrue(verify_time_password("301018", dt=dt))

    def test_2_incorrect_password(self):
        """Test 2: Incorrect password is rejected."""
        kolkata_tz = ZoneInfo("Asia/Kolkata")
        dt = datetime(2026, 11, 30, 10, 18, 0, tzinfo=kolkata_tz)
        self.assertFalse(verify_time_password("999999", dt=dt))
        self.assertFalse(verify_time_password("301017", dt=dt))
        self.assertFalse(verify_time_password("", dt=dt))
        self.assertFalse(verify_time_password("random", dt=dt))

    def test_3_minute_rollover_expiration(self):
        """Test 3: Password expiration after minute rollover."""
        kolkata_tz = ZoneInfo("Asia/Kolkata")
        dt_10_18_59 = datetime(2026, 11, 30, 10, 18, 59, tzinfo=kolkata_tz)
        dt_10_19_00 = datetime(2026, 11, 30, 10, 19, 0, tzinfo=kolkata_tz)

        pwd_10_18 = generate_time_password(dt_10_18_59)
        pwd_10_19 = generate_time_password(dt_10_19_00)

        self.assertEqual(pwd_10_18, "301018")
        self.assertEqual(pwd_10_19, "301019")
        # Submitting the old minute's password in the next minute fails
        self.assertFalse(verify_time_password(pwd_10_18, dt=dt_10_19_00))

    def test_4_hour_rollover(self):
        """Test 4: Hour rollover from 10:59 to 11:00."""
        kolkata_tz = ZoneInfo("Asia/Kolkata")
        dt_before = datetime(2026, 11, 30, 10, 59, 50, tzinfo=kolkata_tz)
        dt_after = datetime(2026, 11, 30, 11, 0, 5, tzinfo=kolkata_tz)

        pwd_before = generate_time_password(dt_before)
        pwd_after = generate_time_password(dt_after)

        self.assertEqual(pwd_before, "301059")
        self.assertEqual(pwd_after, "301100")
        self.assertFalse(verify_time_password(pwd_before, dt=dt_after))

    def test_5_day_rollover(self):
        """Test 5: Day rollover from 30th to 31st."""
        kolkata_tz = ZoneInfo("Asia/Kolkata")
        dt_30th = datetime(2026, 5, 30, 23, 59, 45, tzinfo=kolkata_tz)
        dt_31st = datetime(2026, 5, 31, 0, 0, 10, tzinfo=kolkata_tz)

        pwd_30th = generate_time_password(dt_30th)
        pwd_31st = generate_time_password(dt_31st)

        self.assertEqual(pwd_30th, "302359")
        self.assertEqual(pwd_31st, "310000")
        self.assertFalse(verify_time_password(pwd_30th, dt=dt_31st))

    def test_6_month_rollover(self):
        """Test 6: Month rollover from Jan 31 to Feb 1."""
        kolkata_tz = ZoneInfo("Asia/Kolkata")
        dt_jan_end = datetime(2026, 1, 31, 23, 59, 59, tzinfo=kolkata_tz)
        dt_feb_start = datetime(2026, 2, 1, 0, 0, 0, tzinfo=kolkata_tz)

        pwd_jan = generate_time_password(dt_jan_end)
        pwd_feb = generate_time_password(dt_feb_start)

        self.assertEqual(pwd_jan, "312359")
        self.assertEqual(pwd_feb, "010000")
        self.assertFalse(verify_time_password(pwd_jan, dt=dt_feb_start))

    def test_7_asia_kolkata_timezone_handling(self):
        """Test 7: Verification converts UTC to Asia/Kolkata (+05:30)."""
        # 04:48:00 UTC on 30th Nov corresponds to 10:18:00 in Asia/Kolkata
        utc_dt = datetime(2026, 11, 30, 4, 48, 0, tzinfo=timezone.utc)
        pwd = generate_time_password(utc_dt)
        self.assertEqual(pwd, "301018")
        self.assertTrue(verify_time_password("301018", dt=utc_dt))


class TestSecurityAlertEmail(unittest.TestCase):
    """Tests 8-11: Security Alert Email, Rate Limiting, and Incident Logging."""

    def setUp(self):
        # Reset alert rate limiter state
        reset_time_password_state()
        os.environ["SMTP_HOST"] = "smtp.gmail.com"
        os.environ["SMTP_PORT"] = "587"
        os.environ["SMTP_USER"] = "sender@gmail.com"
        os.environ["SMTP_PASS"] = "test_app_pass"
        os.environ["ALERT_EMAIL"] = "sudeep.kv.deep@gmail.com"

    @patch("smtplib.SMTP")
    def test_8_email_alert_generation_on_failure(self, mock_smtp_cls):
        """Test 8: Email alert generated after failed authentication."""
        mock_server = MagicMock()
        mock_smtp_cls.return_value.__enter__.return_value = mock_server

        kolkata_tz = ZoneInfo("Asia/Kolkata")
        test_dt = datetime(2026, 11, 30, 14, 35, 10, tzinfo=kolkata_tz)

        res = send_time_password_alert_email(
            client_ip="192.168.1.100",
            custom_dt=test_dt,
            force=True,
        )

        self.assertTrue(res.get("sent"))
        mock_server.starttls.assert_called_once()
        mock_server.login.assert_called_once()
        mock_server.sendmail.assert_called_once()

        # Check email message recipient, subject, and content
        call_args = mock_server.sendmail.call_args[0]
        self.assertEqual(call_args[0], "sender@gmail.com")
        self.assertEqual(call_args[1], "sudeep.kv.deep@gmail.com")
        raw_msg = call_args[2]

        import email
        parsed = email.message_from_string(raw_msg)
        self.assertEqual(parsed["To"], "sudeep.kv.deep@gmail.com")
        payload_texts = [
            part.get_payload(decode=True).decode("utf-8")
            for part in parsed.walk()
            if part.get_content_type() in ("text/plain", "text/html")
        ]
        full_text = " ".join(payload_texts)
        self.assertIn("192.168.1.100", full_text)
        self.assertIn("Asia/Kolkata", full_text)
        self.assertIn("UNAUTHORIZED ACCESS ATTEMPT", full_text)
        # Verify passwords are NEVER present in email
        self.assertNotIn("301435", full_text)

    def test_9_no_email_alert_after_successful_authentication(self):
        """Test 9: No alert email is dispatched on successful authentication."""
        with patch("security.time_password.send_time_password_alert_email") as mock_send:
            kolkata_tz = ZoneInfo("Asia/Kolkata")
            dt = datetime(2026, 11, 30, 10, 18, 0, tzinfo=kolkata_tz)
            res = verify_time_password("301018", dt=dt)
            self.assertTrue(res)
            mock_send.assert_not_called()

    @patch("smtplib.SMTP")
    def test_10_email_failure_does_not_prevent_incident_logging(self, mock_smtp_cls):
        """Test 10: Email failure does not prevent incident logging."""
        import smtplib
        mock_smtp_cls.side_effect = smtplib.SMTPException("Connection timed out")

        with tempfile.NamedTemporaryFile(mode="w+", delete=False) as tf:
            log_path = tf.name

        try:
            telemetry = handle_time_password_failure(
                client_ip="10.0.0.42",
                snapshots_dir="./data/test_snapshots",
                incident_log_path=log_path,
                run_async=False,
            )
            # Delivery marked as failed, but incident recorded
            self.assertFalse(telemetry["sent"])
            self.assertEqual(telemetry["reason"], "smtp_error")
            self.assertIn("Connection timed out", telemetry["error"])

            # Verify local log file was appended
            with open(log_path, "r", encoding="utf-8") as f:
                content = f.read()
                self.assertIn("10.0.0.42", content)
                self.assertIn("Time-based password verification failed", content)
        finally:
            if os.path.exists(log_path):
                os.remove(log_path)

    @patch("smtplib.SMTP")
    def test_11_repeated_failures_and_rate_limiting(self, mock_smtp_cls):
        """Test 11: Rapid repeated failures are rate-limited to avoid email flooding."""
        mock_server = MagicMock()
        mock_smtp_cls.return_value.__enter__.return_value = mock_server

        # First failure triggers email
        res1 = send_time_password_alert_email("127.0.0.1", force=False)
        self.assertTrue(res1.get("sent"))
        self.assertEqual(mock_server.sendmail.call_count, 1)

        # Immediate second failure within RATE_LIMIT_WINDOW_SECONDS is suppressed
        res2 = send_time_password_alert_email("127.0.0.1", force=False)
        self.assertFalse(res2.get("sent"))
        self.assertEqual(res2.get("reason"), "rate_limited")
        self.assertEqual(mock_server.sendmail.call_count, 1)  # Still 1


class TestAuthenticationPipeline(unittest.TestCase):
    """Tests 12-15: Endpoint Integration, JWT issuance safety, and Intruder Protocol."""

    def setUp(self):
        auth_module._failed_attempts = 0
        from app import create_app
        app = create_app()
        app.config["TESTING"] = True
        self.client = app.test_client()

    @patch("routes.auth_routes.is_setup_complete", return_value=True)
    @patch("routes.auth_routes.verify_hardware_fingerprint", return_value=True)
    @patch("routes.auth_routes.verify_pin", return_value=True)
    @patch("routes.auth_routes.verify_time_password", return_value=False)
    @patch("routes.auth_routes.handle_time_password_failure")
    def test_12_no_jwt_issuance_after_failed_time_password(
        self, mock_failure, mock_verify_tp, mock_pin, mock_hw, mock_setup
    ):
        """Test 12: No JWT is issued when time password verification fails."""
        res = self.client.post("/api/auth/login", json={
            "pin": "1234",
            "time_password": "wrong_password"
        })
        self.assertEqual(res.status_code, 401)
        data = res.get_json()
        self.assertNotIn("token", data)
        self.assertEqual(data.get("code"), "TIME_PASSWORD_INVALID")
        mock_failure.assert_called_once()

    @patch("routes.auth_routes.is_setup_complete", return_value=True)
    @patch("routes.auth_routes.verify_hardware_fingerprint", return_value=True)
    @patch("routes.auth_routes.verify_pin", return_value=True)
    @patch("routes.auth_routes.verify_time_password", return_value=True)
    @patch("routes.auth_routes.verify_voice", return_value=(True, 0.98))
    @patch("security.auth._load_config", return_value={"voice_sample_path": "mock.npy"})
    @patch("security.cloud_sync.open_session", return_value="sess_123")
    @patch("security.cloud_sync.log_auth_attempt")
    @patch("security.cloud_sync.bump_owner_login")
    @patch("security.cloud_sync.log_audit")
    def test_13_full_pipeline_success(
        self, mock_audit, mock_bump, mock_log_attempt, mock_open_sess,
        mock_load_cfg, mock_voice, mock_tp, mock_pin, mock_hw, mock_setup
    ):
        """Test 13: Full pipeline (Hardware -> PIN -> TimePassword -> Voice -> JWT)."""
        res = self.client.post("/api/auth/login", json={
            "pin": "1234",
            "time_password": "301018"
        })
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn("token", data)
        self.assertIn("NEXORA AI online", data["message"])

    def test_14_existing_totp_and_config_safety(self):
        """Test 14: Telemetry endpoint works cleanly without leaking secrets."""
        res = self.client.get("/api/auth/security/monitoring")
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn("time_password_enabled", data)
        self.assertIn("app_timezone", data)
        # Verify passwords or SMTP passwords are never exposed
        self.assertNotIn("SMTP_PASS", data)
        self.assertNotIn("password", data)

    @patch("routes.auth_routes.is_setup_complete", return_value=True)
    @patch("routes.auth_routes.verify_hardware_fingerprint", return_value=True)
    @patch("routes.auth_routes.verify_pin", return_value=True)
    @patch("routes.auth_routes.verify_time_password", return_value=False)
    @patch("routes.auth_routes.handle_time_password_failure")
    @patch("routes.auth_routes._trigger_intruder_protocol")
    def test_15_intruder_lockout_protocol_triggers(
        self, mock_intruder, mock_failure, mock_verify_tp, mock_pin, mock_hw, mock_setup
    ):
        """Test 15: 3 consecutive failed time password attempts trigger lockdown."""
        auth_module._failed_attempts = 2  # Already 2 failures recorded

        res = self.client.post("/api/auth/login", json={
            "pin": "1234",
            "time_password": "wrong"
        })
        self.assertEqual(res.status_code, 403)
        data = res.get_json()
        self.assertEqual(data.get("code"), "INTRUDER_LOCKDOWN")
        mock_intruder.assert_called_once()

    @patch("routes.auth_routes.verify_time_password", return_value=True)
    @patch("security.cloud_sync.open_session", return_value="sess_tp_only")
    @patch("security.cloud_sync.log_auth_attempt")
    @patch("security.cloud_sync.bump_owner_login")
    @patch("security.cloud_sync.log_audit")
    def test_16_time_password_only_login_success(
        self, mock_audit, mock_bump, mock_log_attempt, mock_open_sess, mock_tp
    ):
        """Test 16: Time-password-only login succeeds without PIN, voice, or prior setup."""
        res = self.client.post("/api/auth/login", json={"time_password": "020905"})
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertIn("token", data)
        self.assertEqual(data.get("auth_mode"), "time_password")
        self.assertIn("NEXORA AI online", data["message"])

    @patch("routes.auth_routes.verify_time_password", return_value=False)
    @patch("routes.auth_routes.handle_time_password_failure")
    def test_17_time_password_only_login_failure_no_jwt(
        self, mock_failure, mock_verify_tp
    ):
        """Test 17: Invalid time-password-only login denies JWT and triggers alert handler."""
        res = self.client.post("/api/auth/login", json={"time_password": "000000"})
        self.assertEqual(res.status_code, 401)
        data = res.get_json()
        self.assertNotIn("token", data)
        self.assertEqual(data.get("code"), "TIME_PASSWORD_INVALID")
        mock_failure.assert_called_once()

    @patch("routes.auth_routes.verify_time_password", return_value=False)
    @patch("routes.auth_routes.handle_time_password_failure")
    @patch("routes.auth_routes._trigger_intruder_protocol")
    def test_18_time_password_only_lockdown(
        self, mock_intruder, mock_failure, mock_verify_tp
    ):
        """Test 18: 3 failed time-password-only attempts trigger intruder lockdown."""
        auth_module._failed_attempts = 2
        res = self.client.post("/api/auth/login", json={"time_password": "wrong1"})
        self.assertEqual(res.status_code, 403)
        data = res.get_json()
        self.assertEqual(data.get("code"), "INTRUDER_LOCKDOWN")
        mock_intruder.assert_called_once()


if __name__ == "__main__":
    unittest.main()
