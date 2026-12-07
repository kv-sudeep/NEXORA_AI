/**
 * companion_api.ts — Typed client for /api/companion endpoints
 */

const BASE = "";

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string; message?: string }).message || (data as { error?: string }).error || res.statusText);
  }
  return data as T;
}

export interface CompanionCapabilities {
  providers: {
    openai_realtime: { configured: boolean; model: string; transport: string };
    gemini: { configured: boolean; vision_enabled: boolean };
    ollama: { available: boolean; base_url: string; models: string[] };
  };
  automation: {
    windows_uia: boolean;
    playwright: boolean;
    selenium: boolean;
  };
  security: {
    emergency_stopped: boolean;
    policy: CompanionPolicy;
    screen: { sharing_active: boolean; paused: boolean; consented: boolean; last_frame_at: string | null };
  };
}

export interface CompanionPolicy {
  desktop_control_enabled: boolean;
  screen_sharing_consented: boolean;
  browser_automation_enabled: boolean;
  require_approval_for_sensitive: boolean;
  allowed_apps: string[];
  blocked_apps: string[];
  allowed_domains: string[];
  blocked_domains: string[];
}

export interface TaskStep {
  step: string;
  status: string;
  detail?: string;
  timestamp: string;
}

export interface Citation {
  title: string;
  url: string;
  snippet?: string;
}

export interface PendingApproval {
  approval_id: string;
  task_id?: string | null;
  action: string;
  params: Record<string, unknown>;
  reason: string;
  status: string;
  created_at: string;
}

export interface ConverseResponse {
  success: boolean;
  task_id?: string;
  reply: string;
  type: string;
  model?: string;
  steps?: TaskStep[];
  citations?: Citation[];
  pending_approval?: PendingApproval | null;
  emergency_stopped?: boolean;
  timestamp?: string;
}

export async function fetchCapabilities(): Promise<CompanionCapabilities> {
  return apiJson("/api/companion/capabilities");
}

export async function createRealtimeSession(voice = "verse"): Promise<{
  success: boolean;
  configured: boolean;
  session?: { client_secret?: { value: string } };
  model?: string;
  message?: string;
}> {
  const res = await fetch(`${BASE}/api/companion/realtime/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ voice }),
  });
  return res.json();
}

export async function converseWithCompanion(
  payload: {
    message: string;
    screen_frame_b64?: string | null;
    provider?: string;
    language?: string;
    explicit_screen_consent?: boolean;
  },
  signal?: AbortSignal,
): Promise<ConverseResponse> {
  return apiJson("/api/companion/converse", {
    method: "POST",
    body: JSON.stringify(payload),
    signal,
  });
}

export async function setScreenConsent(active: boolean, paused = false, source = "webrtc") {
  return apiJson("/api/companion/screen/consent", {
    method: "POST",
    body: JSON.stringify({ active, paused, source }),
  });
}

export async function analyzeScreenFrame(
  question: string,
  image_b64?: string | null,
  explicit_desktop_capture = false,
): Promise<{ success: boolean; analysis: string; active_window?: { title?: string; process?: string }; engine?: string }> {
  return apiJson("/api/companion/screen/analyze", {
    method: "POST",
    body: JSON.stringify({ question, image_b64, explicit_desktop_capture }),
  });
}

export async function fetchDesktopWindows(): Promise<{
  windows: Array<{ hwnd: number; title: string; process: string; pid: number }>;
}> {
  return apiJson("/api/companion/desktop/windows");
}

export async function inspectForegroundUia(): Promise<{
  success: boolean;
  engine: string;
  window_title: string;
  controls: Array<{ name: string; control_type_id: number; center: { x: number; y: number } }>;
}> {
  return apiJson("/api/companion/desktop/uia");
}

export async function runDesktopAction(action: string, params: Record<string, unknown> = {}, approved = false) {
  return apiJson<{
    success: boolean;
    requires_approval?: boolean;
    approval?: PendingApproval;
    message?: string;
    stdout?: string;
    stderr?: string;
  }>("/api/companion/desktop/action", {
    method: "POST",
    body: JSON.stringify({ action, params, approved }),
  });
}

export async function webSearch(query: string): Promise<{ success: boolean; results: Citation[] }> {
  return apiJson("/api/companion/browser/search", {
    method: "POST",
    body: JSON.stringify({ query }),
  });
}

export async function summarizeUrl(url: string, question?: string): Promise<{
  success: boolean;
  title?: string;
  summary?: string;
  message?: string;
  citations?: Citation[];
}> {
  return apiJson("/api/companion/browser/summarize", {
    method: "POST",
    body: JSON.stringify({ url, question }),
  });
}

export async function researchTopic(query: string): Promise<{
  success: boolean;
  summary: string;
  citations: Citation[];
}> {
  return apiJson("/api/companion/browser/research", {
    method: "POST",
    body: JSON.stringify({ query }),
  });
}

export async function fetchTasksAndApprovals(): Promise<{
  tasks: Array<{
    task_id: string;
    input: string;
    reply: string;
    tool: string;
    model: string;
    status: string;
    steps: TaskStep[];
    citations: Citation[];
    created_at: string;
  }>;
  pending_approvals: PendingApproval[];
}> {
  return apiJson("/api/companion/tasks");
}

export async function resolvePendingApproval(approvalId: string, approved: boolean) {
  return apiJson(`/api/companion/approvals/${approvalId}`, {
    method: "POST",
    body: JSON.stringify({ approved }),
  });
}

export async function cancelTaskById(taskId: string) {
  return apiJson(`/api/companion/tasks/${taskId}/cancel`, { method: "POST" });
}

export async function sendEmergencyStop(action: "stop" | "clear" = "stop") {
  return apiJson<{ stopped: boolean }>("/api/companion/emergency-stop", {
    method: "POST",
    body: JSON.stringify({ action }),
  });
}

export async function fetchCompanionMemory(q = "") {
  return apiJson<{
    facts: Record<string, string>;
    history: Array<{ role: string; text: string; timestamp: number }>;
    tasks: unknown[];
  }>(`/api/companion/memory?q=${encodeURIComponent(q)}`);
}

export async function deleteCompanionMemory(scope: "fact" | "history" | "tasks" | "all", key?: string) {
  return apiJson("/api/companion/memory", {
    method: "DELETE",
    body: JSON.stringify({ scope, key }),
  });
}

export async function fetchSecurityTelemetry() {
  return apiJson<{
    policy: CompanionPolicy;
    pending_approvals: PendingApproval[];
    audit_logs: Array<{ timestamp: string; event_type: string; actor: string; description: string; severity: string }>;
  }>("/api/companion/security");
}

export async function updateSecurityPolicy(updates: Partial<CompanionPolicy>) {
  return apiJson<{ success: boolean; policy: CompanionPolicy }>("/api/companion/security/policy", {
    method: "POST",
    body: JSON.stringify(updates),
  });
}
