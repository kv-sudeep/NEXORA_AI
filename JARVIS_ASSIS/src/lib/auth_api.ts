/**
 * auth_api.ts — JARVIS Frontend
 * In-memory JWT token store + typed API client for the auth endpoints.
 *
 * SECURITY: Token is NEVER written to localStorage or sessionStorage.
 * It lives in a module-level variable and vanishes when the tab closes.
 */

// ── In-Memory Token Store ────────────────────────────────────────────────────

let _token: string | null = null;

export function setToken(token: string): void {
  _token = token;
}

export function getToken(): string | null {
  return _token;
}

export function clearToken(): void {
  _token = null;
}

export function isAuthenticated(): boolean {
  return _token !== null;
}


// ── Config ───────────────────────────────────────────────────────────────────

const BASE_URL = "";

function buildHeaders(requireAuth = false): HeadersInit {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (requireAuth && _token) {
    headers["Authorization"] = `Bearer ${_token}`;
  }
  return headers;
}

export class AuthApiError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
    public readonly remainingAttempts?: number,
  ) {
    super(message);
    this.name = "AuthApiError";
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const payload = data as Partial<LoginError>;
    throw new AuthApiError(
      typeof payload.error === "string" ? payload.error : res.statusText,
      payload.code,
      payload.remaining_attempts,
    );
  }
  return data as T;
}


// ── Types ────────────────────────────────────────────────────────────────────

export interface AuthStatus {
  jarvis: string;
  nexora?: string;
  setup_complete: boolean;
  failed_attempts: number;
  max_attempts: number;
  cloud_sync?: boolean;
  cloud_owner_bound?: boolean;
  time_password_enabled?: boolean;
  app_timezone?: string;
}

export interface SecurityMonitoringData {
  time_password_enabled: boolean;
  app_timezone: string;
  recent_failed_attempts: Array<{
    timestamp: string;
    ip_address: string;
    reason: string;
  }>;
  total_failed_time_passwords: number;
  last_alert_delivery: {
    status: string;
    timestamp: string | null;
    recipient: string;
    error: string | null;
  } | null;
  failed_attempts: number;
  max_attempts: number;
  intruder_locked: boolean;
}

export interface SetupResponse {
  message: string;
  fingerprint_preview: string;
}

export interface VoiceSetupResponse {
  message: string;
  voice_sample: string;
}

export interface LoginResponse {
  message: string;
  token: string;
  voice_similarity?: number;
  auth_mode?: string;
}

export interface LoginError {
  error: string;
  remaining_attempts?: number;
  code?: string;
}


// ── API Calls ────────────────────────────────────────────────────────────────

export async function fetchAuthStatus(): Promise<AuthStatus> {
  const res = await fetch(`${BASE_URL}/api/auth/status`);
  return handleResponse<AuthStatus>(res);
}

export async function runSetup(pin: string): Promise<SetupResponse> {
  const res = await fetch(`${BASE_URL}/api/auth/setup`, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({ pin }),
  });
  return handleResponse<SetupResponse>(res);
}

export async function resetSetup(): Promise<{ message: string }> {
  const res = await fetch(`${BASE_URL}/api/auth/setup`, {
    method: "DELETE",
    headers: buildHeaders(),
  });
  return handleResponse<{ message: string }>(res);
}

export async function enrollVoice(): Promise<VoiceSetupResponse> {
  const res = await fetch(`${BASE_URL}/api/auth/setup/voice`, {
    method: "POST",
    headers: buildHeaders(),
  });
  return handleResponse<VoiceSetupResponse>(res);
}

export async function login(pin?: string, timePassword?: string): Promise<LoginResponse> {
  const payload: Record<string, string> = {};
  if (pin) {
    payload.pin = pin;
  }
  if (timePassword) {
    payload.time_password = timePassword;
  }
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<LoginResponse>(res);
  // Store token in memory
  setToken(data.token);
  return data;
}

export async function loginWithTimePassword(timePassword: string): Promise<LoginResponse> {
  return login(undefined, timePassword);
}

export async function fetchSecurityMonitoring(): Promise<SecurityMonitoringData> {
  const res = await fetch(`${BASE_URL}/api/auth/security/monitoring`);
  return handleResponse<SecurityMonitoringData>(res);
}

export async function fetchProtectedProfile(): Promise<{ identity: string; status: string }> {
  const res = await fetch(`${BASE_URL}/api/auth/me`, {
    headers: buildHeaders(true),
  });
  return handleResponse(res);
}
