/**
 * AuthScreen.tsx — NEXORA AI MODULE 1
 * Full-screen authentication gate using Day & Time-Based Password (DDHHMM).
 * Matches the NEXORA AI HUD aesthetic (Orbitron font, hud-cyan palette).
 */
import React, { useCallback, useEffect, useState } from "react";
import {
<<<<<<< HEAD
=======
  AuthApiError,
  enrollVoice,
>>>>>>> f67c1e47724597800d17bf9d0774677d5c8a3e8d
  fetchAuthStatus,
  loginWithTimePassword,
  type LoginResponse,
} from "@/lib/auth_api";

// ── Types ─────────────────────────────────────────────────────────────────────

type Phase =
  | "boot"                // Checking server status
  | "login_time_password" // Enter 6-digit DDHHMM time password
  | "locked"              // Lockdown state
  | "success";            // Authenticated

interface AuthScreenProps {
  onAuthenticated: (token: LoginResponse) => void;
}

// ── Utilities ─────────────────────────────────────────────────────────────────

const MAX_ATTEMPTS = 3;
const TIME_PWD_LENGTH = 6;

function PinDots({ value, maxLen }: { value: string; maxLen: number }) {
  return (
    <div id="auth-pin-dots" className="flex gap-3 justify-center my-6">
      {Array.from({ length: maxLen }).map((_, i) => (
        <div
          key={i}
          className={`w-4 h-4 rounded-full border-2 transition-all duration-200 ${
            i < value.length
              ? "bg-hud-cyan border-hud-cyan shadow-[0_0_12px_var(--hud-cyan)]"
              : "bg-transparent border-hud-cyan/40"
          }`}
        />
      ))}
    </div>
  );
}

function PinPad({ onDigit, onBackspace, onSubmit, disabled }: {
  onDigit: (d: string) => void;
  onBackspace: () => void;
  onSubmit: () => void;
  disabled: boolean;
}) {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "←", "0", "↵"];
  return (
    <div id="auth-pinpad" className="grid grid-cols-3 gap-3 w-64 mx-auto">
      {keys.map((k) => (
        <button
          key={k}
          disabled={disabled}
          id={`auth-key-${k === "←" ? "back" : k === "↵" ? "enter" : k}`}
          onClick={() => {
            if (k === "←") onBackspace();
            else if (k === "↵") onSubmit();
            else onDigit(k);
          }}
          className={`
            h-14 font-display text-lg tracking-widest rounded
            border border-hud-cyan/30 backdrop-blur
            transition-all duration-150 select-none
            ${disabled
              ? "opacity-30 cursor-not-allowed text-hud-cyan/40"
              : "text-hud-cyan hover:bg-hud-cyan/10 hover:border-hud-cyan/70 hover:shadow-[0_0_16px_var(--hud-cyan)] active:scale-95"
            }
            ${k === "↵" ? "bg-hud-cyan/15 border-hud-cyan/60" : ""}
          `}
        >
          {k}
        </button>
      ))}
    </div>
  );
}

function StatusBadge({ text, color }: { text: string; color: "cyan" | "green" | "red" | "orange" }) {
  const colors = {
    cyan:   "text-hud-cyan border-hud-cyan/50 shadow-[0_0_12px_var(--hud-cyan)]",
    green:  "text-hud-green border-hud-green/50 shadow-[0_0_12px_var(--hud-green)]",
    red:    "text-red-400 border-red-500/50 shadow-[0_0_12px_rgba(255,60,60,0.6)]",
    orange: "text-hud-orange border-hud-orange/50 shadow-[0_0_12px_var(--hud-orange)]",
  };
  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1 border rounded font-display text-[10px] tracking-[0.3em] ${colors[color]}`}>
      <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${
        color === "green" ? "bg-hud-green" :
        color === "red"   ? "bg-red-400"   :
        color === "orange"? "bg-hud-orange" : "bg-hud-cyan"
      }`} />
      {text}
    </div>
  );
}

// ── Lockdown Screen ────────────────────────────────────────────────────────────
function LockdownScreen() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-6 animate-fade-in">
      <div className="relative">
        <div className="w-32 h-32 rounded-full border-2 border-red-500 flex items-center justify-center shadow-[0_0_60px_rgba(255,60,60,0.5)]">
          <svg className="w-16 h-16 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
        </div>
        <div className="absolute inset-0 rounded-full border-2 border-red-500/30 animate-ping" />
      </div>
      <div className="font-display text-3xl tracking-[0.4em] text-red-400 animate-flicker">
        LOCKDOWN
      </div>
      <div className="font-display text-xs tracking-[0.4em] text-red-400/70">
        INTRUDER PROTOCOL ACTIVATED
      </div>
      <div className="text-center text-[11px] tracking-[0.2em] text-muted-foreground max-w-xs leading-relaxed">
        3 FAILED ATTEMPTS DETECTED<br />
        WORKSTATION SECURING · ALERTS DISPATCHED<br />
        WEBCAM SNAPSHOT CAPTURED
      </div>
    </div>
  );
}

// ── Success Screen ─────────────────────────────────────────────────────────────
function SuccessScreen() {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-6 animate-fade-in">
      <div className="relative">
        <div className="w-32 h-32 rounded-full border-2 border-hud-green flex items-center justify-center shadow-[0_0_60px_var(--hud-green)]">
          <svg className="w-16 h-16 text-hud-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div className="absolute inset-0 rounded-full border-2 border-hud-green/30 animate-ping" style={{ animationDuration: "1.5s" }} />
      </div>
      <div className="font-display text-2xl tracking-[0.4em] text-hud-green hud-text-glow animate-flicker">
        ACCESS GRANTED
      </div>
      <div className="font-display text-xs tracking-[0.3em] text-hud-cyan/80">
        TEMPORAL PASSWORD VERIFIED
      </div>
      <div className="font-display text-sm tracking-[0.2em] text-foreground/90">
        WELCOME, SIR. NEXORA AI ONLINE.
      </div>
    </div>
  );
}

// ── Main Auth Screen ───────────────────────────────────────────────────────────

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [phase, setPhase]               = useState<Phase>("boot");
  const [timePassword, setTimePassword] = useState("");
  const [error, setError]               = useState<string | null>(null);
  const [info, setInfo]                 = useState<string | null>(null);
  const [loading, setLoading]           = useState(false);
  const [failedAttempts, setFailed]     = useState(0);

  // ── Boot: check server status, then open password prompt ────────────────
  useEffect(() => {
    (async () => {
      try {
        const s = await fetchAuthStatus();
        setFailed(s.failed_attempts);
        if (s.failed_attempts >= s.max_attempts) {
          setPhase("locked");
        } else {
          setPhase("login_time_password");
        }
      } catch {
        setError("Cannot connect to NEXORA AI backend. Is the Flask server running?");
        setPhase("login_time_password");
      }
    })();
  }, []);

  // ── Time Password Input handlers ────────────────────────────────────────
  const addTimePasswordDigit = useCallback((d: string) => {
    if (timePassword.length < TIME_PWD_LENGTH) setTimePassword((p) => p + d);
    setError(null);
  }, [timePassword]);

  const backspaceTimePassword = useCallback(
    () => setTimePassword((p) => p.slice(0, -1)),
    []
  );

  // ── Login Flow (Day & Time-Based Password Only) ─────────────────────────
  const handleLoginTimePassword = useCallback(async () => {
    if (loading) return;
    setError(null);
    setInfo(null);

    if (timePassword.length !== TIME_PWD_LENGTH) {
      setError("Please enter the complete 6-digit password.");
      return;
    }

    setLoading(true);
    try {
      const result = await loginWithTimePassword(timePassword);
      setPhase("success");
      setTimeout(() => onAuthenticated(result), 1800);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Authentication failed.";
      if (msg.includes("LOCKDOWN") || msg.includes("INTRUDER")) {
        setPhase("locked");
      } else {
        setFailed((prev) => prev + 1);
        setError("⚠ INCORRECT PASSWORD. ALERT DISPATCHED.");
        setTimePassword("");
      }
    } finally {
      setLoading(false);
    }
  }, [loading, timePassword, onAuthenticated]);

  // ── Keyboard support ────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (loading || phase !== "login_time_password") return;
      if (e.key >= "0" && e.key <= "9") {
        addTimePasswordDigit(e.key);
      } else if (e.key === "Backspace") {
        backspaceTimePassword();
      } else if (e.key === "Enter") {
        handleLoginTimePassword();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [loading, phase, addTimePasswordDigit, backspaceTimePassword, handleLoginTimePassword]);

<<<<<<< HEAD
  // ── Render ──────────────────────────────────────────────────────────────
=======
  // ── Setup Flow ──────────────────────────────────────────────────────────
  const handleSetupPinSubmit = async () => {
    setError(null);
    if (setupStep === 1) {
      if (pin.length < 4) { setError("PIN must be at least 4 digits."); return; }
      setSetupStep(2);
      return;
    }
    // Confirm step
    if (confirmPin !== pin) { setError("PINs do not match. Try again."); setPin(""); setConfirmPin(""); setSetupStep(1); return; }
    setLoading(true);
    try {
      await runSetup(pin);
      setInfo("Hardware fingerprint captured. Now enrolling voice...");
      setPhase("setup_voice");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Setup failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceEnroll = async () => {
    setError(null);
    setVoiceActive(true);
    setInfo("Recording for 4 seconds — speak your passphrase now...");
    setLoading(true);
    try {
      await enrollVoice();
      setVoiceActive(false);
      setInfo("Voice enrolled! Setup complete.");
      setTimeout(() => setPhase("login_pin"), 1800);
    } catch (e) {
      setVoiceActive(false);
      setError(e instanceof Error ? e.message : "Voice enrollment failed.");
    } finally {
      setLoading(false);
    }
  };

  // ── Login Flow ──────────────────────────────────────────────────────────
  const handleLoginPin = async () => {
    setError(null);
    if (pin.length < 4) { setError("Enter your PIN."); return; }
    setLoading(true);
    // The backend verifies the PIN and voice together after voice capture.
    setInfo("PIN captured for verification. Continue with the voice check when ready.");
    setPhase("login_voice");
    setLoading(false);
  };

  const handleLoginVoice = async () => {
    setError(null);
    setVoiceActive(true);
    setInfo("Recording voice for 4 seconds — speak your passphrase...");
    setLoading(true);
    try {
      const result = await login(pin);
      setVoiceActive(false);
      setSimilarity(result.voice_similarity);
      setPhase("success");
      setTimeout(() => onAuthenticated(result), 2200);
    } catch (e) {
      setVoiceActive(false);
      const msg = e instanceof Error ? e.message : "Login failed.";
      const apiError = e instanceof AuthApiError ? e : null;
      if (apiError?.code === "INTRUDER_LOCKDOWN" || msg.includes("LOCKDOWN") || msg.includes("INTRUDER")) {
        setFailed(MAX_ATTEMPTS);
        setPhase("locked");
      } else {
        if (apiError?.code === "PIN_INVALID") {
          const attemptsUsed = apiError.remainingAttempts === undefined
            ? Math.min(MAX_ATTEMPTS, failedAttempts + 1)
            : Math.min(MAX_ATTEMPTS, Math.max(0, MAX_ATTEMPTS - apiError.remainingAttempts));
          setFailed(attemptsUsed);
          setError("Incorrect PIN. Check the saved PIN before trying again.");
        } else if (apiError?.code === "VOICE_MISMATCH") {
          const remainingAttempts = apiError.remainingAttempts ?? MAX_ATTEMPTS;
          setFailed(Math.min(MAX_ATTEMPTS, Math.max(0, MAX_ATTEMPTS - remainingAttempts)));
          setError("PIN verified, but voice verification did not match. Check microphone access and repeat the enrolled passphrase. This did not use a PIN attempt.");
        } else {
          setError(msg);
        }
        setPin("");
        setPhase("login_pin");
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Unified submit dispatcher ────────────────────────────────────────────
  const handleSubmit = () => {
    if (loading) return;
    if (phase === "setup_pin") handleSetupPinSubmit();
    if (phase === "login_pin") handleLoginPin();
    if (phase === "login_voice") handleLoginVoice();
  };

  // ── Render ───────────────────────────────────────────────────────────────
>>>>>>> f67c1e47724597800d17bf9d0774677d5c8a3e8d
  return (
    <div
      id="auth-screen"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
      style={{ background: "oklch(0.12 0.04 250)" }}
    >
      {/* Animated grid backdrop */}
      <div className="absolute inset-0 hud-grid-bg opacity-40 pointer-events-none" />

      {/* Radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: "radial-gradient(ellipse 60% 50% at 50% 50%, oklch(0.65 0.22 240 / 0.12) 0%, transparent 70%)",
        }}
      />

      {/* Corner brackets */}
      {["top-4 left-4", "top-4 right-4", "bottom-4 left-4", "bottom-4 right-4"].map((pos, i) => (
        <div
          key={i}
          className={`absolute ${pos} w-8 h-8 border-hud-cyan/50`}
          style={{
            borderTopWidth:    i < 2 ? "2px" : 0,
            borderBottomWidth: i >= 2 ? "2px" : 0,
            borderLeftWidth:   i % 2 === 0 ? "2px" : 0,
            borderRightWidth:  i % 2 === 1 ? "2px" : 0,
          }}
        />
      ))}

      {/* Top label */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 font-display text-[10px] tracking-[0.6em] text-hud-cyan/60 animate-flicker">
        NEXORA AI v2.0 · SECURE BOOT
      </div>

      {/* Failed attempts indicator */}
      {phase === "login_time_password" && failedAttempts > 0 && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2">
          <StatusBadge
            text={`${failedAttempts}/${MAX_ATTEMPTS} ATTEMPTS USED`}
            color="orange"
          />
        </div>
      )}

      {/* Central card */}
      <div
        id="auth-card"
        className="relative hud-panel rounded-lg p-10 w-full max-w-sm mx-4 flex flex-col items-center animate-rise"
      >
        {/* NEXORA AI Core Emblem */}
        <div className="relative mb-4">
          <div
            className="w-20 h-20 rounded-full border-2 border-hud-cyan flex items-center justify-center"
            style={{ boxShadow: "0 0 30px var(--hud-cyan), inset 0 0 20px oklch(0.65 0.22 240 / 0.2)" }}
          >
            <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none">
              <circle cx="24" cy="24" r="10" stroke="var(--hud-cyan)" strokeWidth="1.5" />
              <circle cx="24" cy="24" r="5"  fill="var(--hud-cyan)" opacity="0.8" />
              {[0, 60, 120, 180, 240, 300].map((deg, i) => (
                <line
                  key={i}
                  x1="24" y1="14"
                  x2="24" y2="4"
                  stroke="var(--hud-cyan)"
                  strokeWidth="1"
                  opacity="0.6"
                  transform={`rotate(${deg} 24 24)`}
                />
              ))}
            </svg>
          </div>
          <div className="absolute inset-0 rounded-full border border-hud-cyan/20 animate-spin-slow" />
        </div>

        <div className="font-display text-xl tracking-[0.4em] text-hud-cyan hud-text-glow mb-5">
          NEXORA AI
        </div>

        {/* ── Phase content ── */}

        {phase === "boot" && (
          <div className="flex flex-col items-center gap-3">
            <StatusBadge text="CONNECTING TO BACKEND..." color="cyan" />
          </div>
        )}

        {phase === "locked" && <LockdownScreen />}
        {phase === "success" && <SuccessScreen />}

        {phase === "login_time_password" && (
          <div className="w-full flex flex-col items-center">
            <StatusBadge text="ENTER PASSWORD" color="cyan" />

            <PinDots value={timePassword} maxLen={TIME_PWD_LENGTH} />

            <PinPad
              onDigit={addTimePasswordDigit}
              onBackspace={backspaceTimePassword}
              onSubmit={handleLoginTimePassword}
              disabled={loading}
            />
          </div>
        )}

        {/* Error / Info messages */}
        {error && (
          <div
            id="auth-error-msg"
            className="mt-4 font-display text-[10px] tracking-[0.3em] text-red-400 text-center animate-fade-in"
          >
            {error}
          </div>
        )}
        {info && !error && (
          <div
            id="auth-info-msg"
            className="mt-4 font-display text-[10px] tracking-[0.3em] text-hud-green text-center animate-fade-in"
          >
            ✓ {info}
          </div>
        )}
      </div>

      {/* Bottom label */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 font-display text-[9px] tracking-[0.5em] text-hud-cyan/30 animate-flicker">
        ENCRYPTION · AES-256 · TIME-LOCKED · JWT SESSION
      </div>
    </div>
  );
}
