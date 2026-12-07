/**
 * CompanionWorkspace.tsx — Full-Featured Real-Time Desktop AI Companion Studio
 * Integrates 3D Lip-Synced Avatar (full-screen & minimized floating mode),
 * Real-Time Voice / OpenAI WebRTC / Barge-In, Explicit Screen Awareness,
 * Windows UIA Desktop Control, Browser Research with Citations, Task Timeline,
 * Permission Approvals, Emergency Stop, Searchable Memory, and Security Allowlists.
 */
import React, { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  AlertOctagon,
  Brain,
  Check,
  Code2,
  FolderOpen,
  Globe,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Monitor,
  Palette,
  RefreshCw,
  Search,
  Send,
  Shield,
  Square,
  Trash2,
  VolumeX,
  X,
} from "lucide-react";
import { Avatar3D, type AvatarTheme } from "./Avatar3D";
import { ScreenShareMonitor } from "./ScreenShareMonitor";
import { useRealtimeCompanion } from "@/hooks/use-realtime-companion";
import {
  cancelTaskById,
  deleteCompanionMemory,
  fetchCapabilities,
  fetchCompanionMemory,
  fetchDesktopWindows,
  fetchSecurityTelemetry,
  fetchTasksAndApprovals,
  inspectForegroundUia,
  researchTopic,
  runDesktopAction,
  resolvePendingApproval,
  sendEmergencyStop,
  summarizeUrl,
  updateSecurityPolicy,
  webSearch,
  type Citation,
  type CompanionCapabilities,
  type CompanionPolicy,
} from "@/lib/companion_api";

type RightTab = "screen" | "tasks" | "desktop" | "browser" | "memory" | "security";

export function CompanionWorkspace() {
  const [caps, setCaps] = useState<CompanionCapabilities | null>(null);
  const [provider, setProvider] = useState("auto");
  const [language, setLanguage] = useState("en-US");
  const [voiceName, setVoiceName] = useState("");
  const [avatarTheme, setAvatarTheme] = useState<AvatarTheme>("cyan");
  const [continuousMode, setContinuousMode] = useState(true);
  const [wakeWordOnly, setWakeWordOnly] = useState(false);
  const [fullscreenAvatar, setFullscreenAvatar] = useState(false);
  const [minimizedFloating, setMinimizedFloating] = useState(false);
  const [emergencyStopped, setEmergencyStopped] = useState(false);
  const [activeTab, setActiveTab] = useState<RightTab>("screen");
  const [inputText, setInputText] = useState("");

  // Screen refs shared between ScreenShareMonitor & useRealtimeCompanion
  const getScreenFrameRef = useRef<() => string | null>(() => null);
  const isScreenActiveRef = useRef<() => boolean>(() => false);

  // Sub-panel states
  const [windowsList, setWindowsList] = useState<Array<{ hwnd: number; title: string; process: string }>>([]);
  const [uiaControls, setUiaControls] = useState<Array<{ name: string; control_type_id: number; center: { x: number; y: number } }>>([]);
  const [uiaWindowTitle, setUiaWindowTitle] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [urlToSummarize, setUrlToSummarize] = useState("");
  const [browserSummary, setBrowserSummary] = useState("");
  const [citations, setCitations] = useState<Citation[]>([]);
  const [memoryQuery, setMemoryQuery] = useState("");
  const [memoryData, setMemoryData] = useState<{ facts: Record<string, string>; history: Array<{ role: string; text: string; timestamp: number }> }>({ facts: {}, history: [] });
  const [policy, setPolicy] = useState<CompanionPolicy | null>(null);
  const [auditLogs, setAuditLogs] = useState<Array<{ timestamp: string; event_type: string; actor: string; description: string; severity: string }>>([]);
  const [taskHistory, setTaskHistory] = useState<Array<{ task_id: string; input: string; status: string; tool: string; created_at: string }>>([]);

  const companion = useRealtimeCompanion({
    getScreenFrame: () => getScreenFrameRef.current(),
    isScreenActive: () => isScreenActiveRef.current(),
    provider,
    language,
    selectedVoiceName: voiceName,
    continuousMode,
    wakeWordOnly,
  });

  const chatEndRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [companion.turns, companion.interimText]);

  const refreshAll = async () => {
    try {
      const [c, t, s, m] = await Promise.all([
        fetchCapabilities(),
        fetchTasksAndApprovals(),
        fetchSecurityTelemetry(),
        fetchCompanionMemory(memoryQuery),
      ]);
      setCaps(c);
      setEmergencyStopped(c.security.emergency_stopped);
      setTaskHistory(t.tasks);
      companion.setPendingApprovals(t.pending_approvals);
      setPolicy(s.policy);
      setAuditLogs(s.audit_logs);
      setMemoryData({ facts: m.facts, history: m.history });
    } catch {}
  };

  useEffect(() => {
    refreshAll();
  }, []);

  const handleEmergencyStop = async () => {
    companion.interruptSpeech();
    companion.stopMicConversation();
    companion.disconnectWebRTC();
    const res = await sendEmergencyStop(emergencyStopped ? "clear" : "stop");
    setEmergencyStopped(res.stopped);
    refreshAll();
  };

  const handleApproval = async (approvalId: string, approved: boolean) => {
    await resolvePendingApproval(approvalId, approved);
    companion.setPendingApprovals((prev) => prev.filter((p) => p.approval_id !== approvalId));
    refreshAll();
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    companion.sendTurn(inputText);
    setInputText("");
  };

  return (
    <div className="min-h-screen bg-[#050914] text-foreground flex flex-col">
      {/* Top Command Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hud-cyan/25 bg-black/60 px-4 py-2.5 backdrop-blur">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="rounded border border-hud-cyan/40 px-2.5 py-1 font-display text-[10px] tracking-[0.25em] text-hud-cyan hover:bg-hud-cyan/15"
          >
            ‹ MAIN HUD
          </Link>
          <div>
            <div className="font-display text-sm tracking-[0.35em] text-hud-cyan hud-text-glow">
              NEXORA AI · REAL-TIME COMPANION
            </div>
            <div className="flex flex-wrap gap-2 text-[9px] font-mono text-hud-cyan/60 mt-0.5">
              <span>GEMINI: {caps?.providers.gemini.configured ? "READY" : "OFF"}</span>
              <span>· OLLAMA: {caps?.providers.ollama.available ? `ONLINE (${caps.providers.ollama.models.length})` : "STANDBY"}</span>
              <span>· WEBRTC REALTIME: {caps?.providers.openai_realtime.configured ? "ENABLED" : "VOICE-LOOP MODE"}</span>
              <span>· WIN UIA: {caps?.automation.windows_uia ? "ACTIVE" : "N/A"}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Mic Indicator */}
          <span
            className={`flex items-center gap-1.5 rounded border px-2 py-1 font-display text-[10px] tracking-widest ${
              companion.avatarState === "listening"
                ? "border-hud-green/60 bg-hud-green/15 text-hud-green"
                : "border-hud-cyan/30 text-hud-cyan/60"
            }`}
          >
            <Mic className="h-3 w-3" />
            {companion.avatarState === "listening" ? "MIC LIVE" : "MIC READY"}
          </span>

          {/* Theme Picker */}
          <div className="flex items-center gap-1 rounded border border-hud-cyan/30 px-2 py-1">
            <Palette className="h-3 w-3 text-hud-cyan" />
            <select
              value={avatarTheme}
              onChange={(e) => setAvatarTheme(e.target.value as AvatarTheme)}
              className="bg-transparent font-display text-[10px] text-hud-cyan outline-none"
            >
              <option value="cyan" className="bg-slate-950">CYBER CYAN</option>
              <option value="gold" className="bg-slate-950">SOLAR GOLD</option>
              <option value="violet" className="bg-slate-950">NEURAL VIOLET</option>
              <option value="emerald" className="bg-slate-950">EMERALD</option>
            </select>
          </div>

          {/* Emergency Stop */}
          <button
            onClick={handleEmergencyStop}
            className={`flex items-center gap-1.5 rounded border px-3 py-1 font-display text-[10px] tracking-[0.2em] transition-all ${
              emergencyStopped
                ? "border-amber-400 bg-amber-500/20 text-amber-300"
                : "border-red-500 bg-red-600/25 text-red-300 hover:bg-red-600/40 shadow-[0_0_16px_rgba(239,68,68,0.45)]"
            }`}
          >
            <AlertOctagon className="h-3.5 w-3.5" />
            {emergencyStopped ? "RESET SAFETY LOCK" : "EMERGENCY STOP"}
          </button>
        </div>
      </header>

      {/* Pending Approvals Alert Bar */}
      {companion.pendingApprovals.length > 0 && (
        <div className="border-b border-amber-400/40 bg-amber-500/10 px-4 py-2 space-y-1.5">
          {companion.pendingApprovals.map((req) => (
            <div key={req.approval_id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-mono text-amber-200">
                ⚠ APPROVAL REQUIRED [{req.action.toUpperCase()}]: {req.reason}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleApproval(req.approval_id, true)}
                  className="flex items-center gap-1 rounded border border-hud-green bg-hud-green/20 px-2.5 py-1 font-display text-[10px] text-hud-green hover:bg-hud-green/30"
                >
                  <Check className="h-3 w-3" /> APPROVE
                </button>
                <button
                  onClick={() => handleApproval(req.approval_id, false)}
                  className="flex items-center gap-1 rounded border border-red-500 bg-red-500/20 px-2.5 py-1 font-display text-[10px] text-red-300 hover:bg-red-500/30"
                >
                  <X className="h-3 w-3" /> DENY
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Responsive Grid */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 max-w-[1600px] w-full mx-auto">
        {/* LEFT COLUMN: 3D Avatar + Voice Controls + Transcription */}
        <section className={`${fullscreenAvatar ? "lg:col-span-12" : "lg:col-span-6"} flex flex-col gap-3`}>
          <div className="relative">
            <Avatar3D
              avatarState={companion.avatarState}
              speechLevelRef={companion.speechLevelRef}
              theme={avatarTheme}
              fullscreen={fullscreenAvatar}
            />
            <div className="absolute top-3 right-3 z-10 flex gap-1.5">
              <button
                onClick={() => setMinimizedFloating((v) => !v)}
                title="Toggle Minimized Floating Assistant"
                className="rounded border border-hud-cyan/40 bg-black/70 p-1.5 text-hud-cyan hover:bg-hud-cyan/20"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setFullscreenAvatar((v) => !v)}
                title="Toggle Full-Screen Conversation Mode"
                className="rounded border border-hud-cyan/40 bg-black/70 p-1.5 text-hud-cyan hover:bg-hud-cyan/20"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Voice Control Bar */}
          <div className="rounded-lg border border-hud-cyan/30 bg-black/50 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={companion.avatarState === "listening" ? companion.stopMicConversation : companion.startMicConversation}
                className={`flex items-center gap-1.5 rounded border px-3 py-1.5 font-display text-[10px] tracking-[0.2em] ${
                  companion.avatarState === "listening"
                    ? "border-red-400 bg-red-500/20 text-red-300"
                    : "border-hud-cyan bg-hud-cyan/15 text-hud-cyan hover:bg-hud-cyan/25"
                }`}
              >
                {companion.avatarState === "listening" ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                {companion.avatarState === "listening" ? "STOP MIC" : "TALK NOW"}
              </button>

              <button
                onClick={companion.interruptSpeech}
                className="flex items-center gap-1 rounded border border-amber-400/50 bg-amber-400/10 px-2.5 py-1.5 font-display text-[10px] tracking-widest text-amber-300 hover:bg-amber-400/20"
              >
                <VolumeX className="h-3.5 w-3.5" /> INTERRUPT
              </button>

              {caps?.providers.openai_realtime.configured && (
                <button
                  onClick={companion.webrtcConnected ? companion.disconnectWebRTC : companion.connectOpenAIWebRTC}
                  className="rounded border border-hud-green/50 bg-hud-green/10 px-2.5 py-1.5 font-display text-[10px] text-hud-green"
                >
                  {companion.webrtcConnected ? "DISCONNECT WEBRTC" : "CONNECT OPENAI WEBRTC"}
                </button>
              )}

              <label className="ml-auto flex items-center gap-1.5 text-[10px] font-mono text-hud-cyan/80 cursor-pointer">
                <input type="checkbox" checked={continuousMode} onChange={(e) => setContinuousMode(e.target.checked)} />
                Continuous
              </label>
              <label className="flex items-center gap-1.5 text-[10px] font-mono text-hud-cyan/80 cursor-pointer">
                <input type="checkbox" checked={wakeWordOnly} onChange={(e) => setWakeWordOnly(e.target.checked)} />
                Wake "Nexora"
              </label>
            </div>

            {/* Selectors: AI Model, Language, Voice */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className="rounded border border-hud-cyan/30 bg-black/70 px-2 py-1 text-hud-cyan outline-none"
              >
                <option value="auto">AI: Auto (Gemini + Ollama)</option>
                <option value="gemini">AI: Gemini Cloud</option>
                <option value="ollama">AI: Local Ollama</option>
              </select>

              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="rounded border border-hud-cyan/30 bg-black/70 px-2 py-1 text-hud-cyan outline-none"
              >
                <option value="en-US">Lang: English (US)</option>
                <option value="en-IN">Lang: English (India)</option>
                <option value="hi-IN">Lang: Hindi (IN)</option>
                <option value="es-ES">Lang: Spanish</option>
                <option value="fr-FR">Lang: French</option>
              </select>

              <select
                value={voiceName}
                onChange={(e) => setVoiceName(e.target.value)}
                className="rounded border border-hud-cyan/30 bg-black/70 px-2 py-1 text-hud-cyan outline-none"
              >
                <option value="">Voice: System Default</option>
                {companion.availableVoices.slice(0, 20).map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>

            {companion.voiceError && (
              <div className="rounded border border-red-500/40 bg-red-500/10 px-2.5 py-1 font-mono text-[11px] text-red-300">
                {companion.voiceError}
              </div>
            )}

            {/* Live Transcript & Chat Feed */}
            <div className="h-52 overflow-y-auto space-y-2 rounded border border-hud-cyan/20 bg-black/60 p-2.5 font-sans text-xs">
              {companion.turns.map((t) => (
                <div key={t.id} className={`flex flex-col ${t.role === "user" ? "items-end" : "items-start"}`}>
                  <span className="text-[9px] font-mono text-hud-cyan/50">
                    {t.role === "user" ? "YOU" : `NEXORA (${t.model || "ai"})`}
                  </span>
                  <div
                    className={`max-w-[90%] rounded px-2.5 py-1.5 ${
                      t.role === "user"
                        ? "bg-blue-500/15 border border-blue-400/30 text-blue-100"
                        : "bg-hud-cyan/10 border border-hud-cyan/30 text-cyan-50"
                    }`}
                  >
                    <div>{t.text}</div>
                    {t.citations && t.citations.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5 border-t border-hud-cyan/20 pt-1">
                        {t.citations.map((c, idx) => (
                          <a
                            key={idx}
                            href={c.url}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded bg-black/40 px-1.5 py-0.5 text-[10px] text-hud-cyan underline"
                          >
                            {c.title.slice(0, 36)}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {companion.interimText && (
                <div className="text-right font-mono text-[11px] italic text-hud-cyan/60">
                  Listening: "{companion.interimText}..."
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Text Input */}
            <form onSubmit={handleSendText} className="flex gap-2">
              <input
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder='Try: "Explain what is displayed on my screen" or "Open VS Code"'
                className="flex-1 rounded border border-hud-cyan/35 bg-black/70 px-3 py-2 text-xs text-foreground placeholder:text-hud-cyan/40 outline-none focus:border-hud-cyan"
              />
              <button
                type="submit"
                className="flex items-center gap-1 rounded border border-hud-cyan bg-hud-cyan/20 px-3 py-2 font-display text-[10px] tracking-widest text-hud-cyan hover:bg-hud-cyan/30"
              >
                <Send className="h-3.5 w-3.5" /> SEND
              </button>
            </form>
          </div>
        </section>

        {/* RIGHT COLUMN: Screen, Tasks, Desktop UIA, Browser, Memory, Security */}
        {!fullscreenAvatar && (
          <section className="lg:col-span-6 flex flex-col rounded-lg border border-hud-cyan/30 bg-black/50 p-3">
            {/* Navigation Tabs */}
            <div className="flex flex-wrap gap-1.5 border-b border-hud-cyan/20 pb-2.5 mb-3">
              {[
                { id: "screen", label: "SCREEN", icon: Monitor },
                { id: "tasks", label: "TASKS", icon: Activity },
                { id: "desktop", label: "DESKTOP", icon: Code2 },
                { id: "browser", label: "BROWSER", icon: Globe },
                { id: "memory", label: "MEMORY", icon: Brain },
                { id: "security", label: "SECURITY", icon: Shield },
              ].map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => {
                    setActiveTab(id as RightTab);
                    refreshAll();
                  }}
                  className={`flex items-center gap-1 rounded border px-2.5 py-1 font-display text-[10px] tracking-widest ${
                    activeTab === id
                      ? "border-hud-cyan bg-hud-cyan/20 text-hud-cyan"
                      : "border-hud-cyan/20 text-hud-cyan/60 hover:text-hud-cyan"
                  }`}
                >
                  <Icon className="h-3 w-3" /> {label}
                </button>
              ))}
            </div>

            {/* Tab 1: Live Screen Awareness */}
            {activeTab === "screen" && (
              <ScreenShareMonitor
                onFrameCaptureRef={getScreenFrameRef}
                onActiveStateRef={isScreenActiveRef}
                onAnalysisResult={(q, a) => {
                  companion.sendTurn(`[Screen Inspection Result for "${q}"]: ${a}`);
                }}
              />
            )}

            {/* Tab 2: Task Execution Timeline */}
            {activeTab === "tasks" && (
              <div className="space-y-3 overflow-y-auto max-h-[540px]">
                <div className="text-[10px] font-display tracking-widest text-hud-cyan/70">CURRENT EXECUTION STEPS</div>
                {companion.activeSteps.length === 0 ? (
                  <div className="text-xs text-muted-foreground">No active task steps yet.</div>
                ) : (
                  <div className="space-y-1.5">
                    {companion.activeSteps.map((s, idx) => (
                      <div key={idx} className="flex items-center justify-between rounded border border-hud-cyan/20 bg-hud-cyan/5 px-2.5 py-1.5 text-xs">
                        <span>{s.step}</span>
                        <span className="font-mono text-[10px] text-hud-green">{s.status.toUpperCase()}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-hud-cyan/20">
                  <span className="text-[10px] font-display tracking-widest text-hud-cyan/70">TASK HISTORY</span>
                  <button onClick={refreshAll} className="text-hud-cyan/70 hover:text-hud-cyan">
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="space-y-1.5">
                  {taskHistory.map((t) => (
                    <div key={t.task_id} className="flex items-center justify-between rounded border border-hud-cyan/15 bg-black/50 px-2.5 py-1.5 text-xs">
                      <div className="truncate max-w-[70%]">
                        <span className="font-mono text-hud-cyan mr-2">[{t.tool}]</span>
                        {t.input}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-hud-cyan/70">{t.status}</span>
                        {t.status === "running" && (
                          <button
                            onClick={() => cancelTaskById(t.task_id).then(refreshAll)}
                            className="text-red-400 hover:text-red-300"
                            title="Cancel Task"
                          >
                            <Square className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 3: Windows Desktop & UIA Control */}
            {activeTab === "desktop" && (
              <div className="space-y-3 overflow-y-auto max-h-[540px]">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    onClick={() => runDesktopAction("open_app", { app: "code", path: "D:\\NEXORA_AI" })}
                    className="flex items-center justify-center gap-1.5 rounded border border-hud-cyan/40 bg-hud-cyan/10 py-2 font-display text-[10px] text-hud-cyan hover:bg-hud-cyan/20"
                  >
                    <Code2 className="h-3.5 w-3.5" /> OPEN VS CODE
                  </button>
                  <button
                    onClick={() => runDesktopAction("open_folder", { path: "D:\\NEXORA_AI" })}
                    className="flex items-center justify-center gap-1.5 rounded border border-hud-cyan/40 bg-hud-cyan/10 py-2 font-display text-[10px] text-hud-cyan hover:bg-hud-cyan/20"
                  >
                    <FolderOpen className="h-3.5 w-3.5" /> PROJECT FOLDER
                  </button>
                  <button
                    onClick={async () => {
                      const [w, u] = await Promise.all([fetchDesktopWindows(), inspectForegroundUia()]);
                      setWindowsList(w.windows);
                      setUiaWindowTitle(u.window_title);
                      setUiaControls(u.controls);
                    }}
                    className="flex items-center justify-center gap-1.5 rounded border border-hud-green/40 bg-hud-green/10 py-2 font-display text-[10px] text-hud-green hover:bg-hud-green/20"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> SCAN WINDOWS/UIA
                  </button>
                </div>

                {windowsList.length > 0 && (
                  <div className="space-y-1">
                    <div className="font-display text-[10px] tracking-widest text-hud-cyan/70">OPEN WINDOWS (CLICK TO FOCUS)</div>
                    <div className="max-h-36 overflow-y-auto space-y-1">
                      {windowsList.map((w) => (
                        <button
                          key={w.hwnd}
                          onClick={() => runDesktopAction("switch_window", { title: w.title })}
                          className="w-full text-left flex justify-between rounded border border-hud-cyan/20 bg-black/50 px-2 py-1 text-[11px] hover:border-hud-cyan"
                        >
                          <span className="truncate">{w.title}</span>
                          <span className="font-mono text-hud-cyan/50 ml-2">{w.process}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {uiaControls.length > 0 && (
                  <div className="space-y-1">
                    <div className="font-display text-[10px] tracking-widest text-hud-cyan/70">
                      UIA CONTROLS · {uiaWindowTitle}
                    </div>
                    <div className="max-h-36 overflow-y-auto space-y-1">
                      {uiaControls.map((c, idx) => (
                        <div key={idx} className="flex justify-between rounded border border-hud-cyan/15 px-2 py-1 text-[11px]">
                          <span className="truncate">{c.name || `Control#${c.control_type_id}`}</span>
                          <span className="font-mono text-hud-cyan/50">({c.center.x}, {c.center.y})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab 4: Live Internet & Browser Intelligence */}
            {activeTab === "browser" && (
              <div className="space-y-3 overflow-y-auto max-h-[540px]">
                <div className="flex gap-2">
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Web search / multi-source AI research..."
                    className="flex-1 rounded border border-hud-cyan/30 bg-black/70 px-2.5 py-1.5 text-xs outline-none"
                  />
                  <button
                    onClick={async () => {
                      const res = await webSearch(searchQuery);
                      setCitations(res.results);
                    }}
                    className="rounded border border-hud-cyan/50 bg-hud-cyan/15 px-2.5 py-1.5 font-display text-[10px] text-hud-cyan"
                  >
                    <Search className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={async () => {
                      const res = await researchTopic(searchQuery);
                      setBrowserSummary(res.summary);
                      setCitations(res.citations);
                    }}
                    className="rounded border border-hud-green/50 bg-hud-green/15 px-2.5 py-1.5 font-display text-[10px] text-hud-green"
                  >
                    RESEARCH
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    value={urlToSummarize}
                    onChange={(e) => setUrlToSummarize(e.target.value)}
                    placeholder="https://... (Summarize or inspect URL)"
                    className="flex-1 rounded border border-hud-cyan/30 bg-black/70 px-2.5 py-1.5 text-xs outline-none"
                  />
                  <button
                    onClick={async () => {
                      const res = await summarizeUrl(urlToSummarize);
                      setBrowserSummary(res.summary || res.message || "");
                      setCitations(res.citations || []);
                    }}
                    className="rounded border border-hud-cyan/50 bg-hud-cyan/15 px-3 py-1.5 font-display text-[10px] text-hud-cyan"
                  >
                    SUMMARIZE
                  </button>
                </div>

                {browserSummary && (
                  <div className="rounded border border-hud-cyan/25 bg-hud-cyan/5 p-2.5 text-xs leading-relaxed">
                    {browserSummary}
                  </div>
                )}

                <div className="space-y-1.5">
                  {citations.map((c, idx) => (
                    <a
                      key={idx}
                      href={c.url}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded border border-hud-cyan/20 bg-black/50 p-2 hover:border-hud-cyan"
                    >
                      <div className="font-semibold text-xs text-hud-cyan">{c.title}</div>
                      <div className="truncate font-mono text-[10px] text-hud-cyan/60">{c.url}</div>
                      {c.snippet && <div className="mt-1 text-[11px] text-muted-foreground">{c.snippet}</div>}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Tab 5: Searchable Memory & Retention Controls */}
            {activeTab === "memory" && (
              <div className="space-y-3 overflow-y-auto max-h-[540px]">
                <div className="flex gap-2">
                  <input
                    value={memoryQuery}
                    onChange={(e) => setMemoryQuery(e.target.value)}
                    placeholder="Search stored facts or history..."
                    className="flex-1 rounded border border-hud-cyan/30 bg-black/70 px-2.5 py-1.5 text-xs outline-none"
                  />
                  <button
                    onClick={async () => {
                      const m = await fetchCompanionMemory(memoryQuery);
                      setMemoryData({ facts: m.facts, history: m.history });
                    }}
                    className="rounded border border-hud-cyan/50 bg-hud-cyan/15 px-3 py-1.5 font-display text-[10px] text-hud-cyan"
                  >
                    SEARCH
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => deleteCompanionMemory("history").then(refreshAll)}
                    className="flex items-center gap-1 rounded border border-amber-400/50 px-2 py-1 font-display text-[10px] text-amber-300"
                  >
                    <Trash2 className="h-3 w-3" /> CLEAR HISTORY
                  </button>
                  <button
                    onClick={() => deleteCompanionMemory("tasks").then(refreshAll)}
                    className="flex items-center gap-1 rounded border border-amber-400/50 px-2 py-1 font-display text-[10px] text-amber-300"
                  >
                    <Trash2 className="h-3 w-3" /> CLEAR TASKS
                  </button>
                  <button
                    onClick={() => deleteCompanionMemory("all").then(refreshAll)}
                    className="flex items-center gap-1 rounded border border-red-500/50 px-2 py-1 font-display text-[10px] text-red-300"
                  >
                    <Trash2 className="h-3 w-3" /> WIPE ALL MEMORY
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="font-display text-[10px] tracking-widest text-hud-cyan/70">LONG-TERM FACTS</div>
                  {Object.entries(memoryData.facts).length === 0 ? (
                    <div className="text-xs text-muted-foreground">No stored facts matching filter.</div>
                  ) : (
                    Object.entries(memoryData.facts).map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between rounded border border-hud-cyan/20 px-2.5 py-1.5 text-xs">
                        <span><strong className="text-hud-cyan">{k}:</strong> {v}</span>
                        <button onClick={() => deleteCompanionMemory("fact", k).then(refreshAll)} className="text-red-400">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* Tab 6: Security Allowlists, Privacy & Audit Logs */}
            {activeTab === "security" && policy && (
              <div className="space-y-3 overflow-y-auto max-h-[540px]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center justify-between rounded border border-hud-cyan/25 px-3 py-2">
                    <span>Desktop Control</span>
                    <input
                      type="checkbox"
                      checked={policy.desktop_control_enabled}
                      onChange={(e) => updateSecurityPolicy({ desktop_control_enabled: e.target.checked }).then(refreshAll)}
                    />
                  </label>
                  <label className="flex items-center justify-between rounded border border-hud-cyan/25 px-3 py-2">
                    <span>Approve Sensitive Actions</span>
                    <input
                      type="checkbox"
                      checked={policy.require_approval_for_sensitive}
                      onChange={(e) => updateSecurityPolicy({ require_approval_for_sensitive: e.target.checked }).then(refreshAll)}
                    />
                  </label>
                </div>

                <div className="rounded border border-hud-cyan/20 bg-black/50 p-2.5 text-[11px]">
                  <div className="font-display text-[10px] tracking-widest text-hud-cyan/70 mb-1">ALLOWED DESKTOP APPS</div>
                  <div className="font-mono text-hud-cyan/80">{policy.allowed_apps.join(", ")}</div>
                </div>

                <div className="space-y-1">
                  <div className="font-display text-[10px] tracking-widest text-hud-cyan/70">COMPANION AUDIT TRAIL</div>
                  <div className="max-h-56 overflow-y-auto space-y-1 text-[11px]">
                    {auditLogs.map((l, idx) => (
                      <div key={idx} className="rounded border border-hud-cyan/15 px-2 py-1">
                        <div className="flex justify-between font-mono text-[10px]">
                          <span className={l.severity === "critical" ? "text-red-400" : l.severity === "warning" ? "text-amber-300" : "text-hud-cyan"}>
                            {l.event_type} ({l.actor})
                          </span>
                          <span className="text-hud-cyan/40">{new Date(l.timestamp).toLocaleTimeString()}</span>
                        </div>
                        <div className="text-muted-foreground">{l.description}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Minimized Floating Companion Widget */}
      {minimizedFloating && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col items-center gap-2 rounded-2xl border border-hud-cyan/50 bg-black/85 p-3 shadow-[0_0_30px_rgba(0,240,255,0.25)] backdrop-blur">
          <Avatar3D avatarState={companion.avatarState} speechLevelRef={companion.speechLevelRef} theme={avatarTheme} minimized />
          <div className="flex gap-2">
            <button
              onClick={companion.avatarState === "listening" ? companion.stopMicConversation : companion.startMicConversation}
              className="rounded-full border border-hud-cyan bg-hud-cyan/20 p-2 text-hud-cyan"
            >
              {companion.avatarState === "listening" ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={() => setMinimizedFloating(false)}
              className="rounded-full border border-hud-cyan/40 px-2.5 text-[10px] font-display text-hud-cyan"
            >
              EXPAND
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
