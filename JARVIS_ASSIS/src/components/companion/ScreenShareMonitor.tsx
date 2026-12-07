/**
 * ScreenShareMonitor.tsx — Explicit Screen Awareness & Privacy Control
 * Uses WebRTC getDisplayMedia() with visible sharing indicator, Pause/Resume, and Stop.
 * Never captures screens silently.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Monitor, MonitorOff, Pause, Play, Sparkles, Bug } from "lucide-react";
import { analyzeScreenFrame, setScreenConsent } from "@/lib/companion_api";

export interface ScreenShareMonitorProps {
  onFrameCaptureRef: React.MutableRefObject<() => string | null>;
  onActiveStateRef: React.MutableRefObject<() => boolean>;
  onAnalysisResult: (question: string, analysis: string) => void;
}

export function ScreenShareMonitor({
  onFrameCaptureRef,
  onActiveStateRef,
  onAnalysisResult,
}: ScreenShareMonitorProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [sharing, setSharing] = useState(false);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [privacyNote, setPrivacyNote] = useState("PRIVATE · SCREEN NOT SHARED");

  const captureBase64 = useCallback((): string | null => {
    const vid = videoRef.current;
    if (!vid || !sharing || paused || vid.videoWidth === 0) return null;
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 1280 / vid.videoWidth);
    canvas.width = Math.round(vid.videoWidth * scale);
    canvas.height = Math.round(vid.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.78);
  }, [paused, sharing]);

  useEffect(() => {
    onFrameCaptureRef.current = captureBase64;
    onActiveStateRef.current = () => sharing && !paused;
  }, [captureBase64, onActiveStateRef, onFrameCaptureRef, paused, sharing]);

  const stopSharing = useCallback(async () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setSharing(false);
    setPaused(false);
    setPrivacyNote("PRIVATE · SCREEN NOT SHARED");
    await setScreenConsent(false, false, "webrtc").catch(() => {});
  }, []);

  const startSharing = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 10 },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        stopSharing();
      });
      setSharing(true);
      setPaused(false);
      setPrivacyNote("LIVE · EXPLICIT SCREEN SHARE ACTIVE");
      await setScreenConsent(true, false, "webrtc").catch(() => {});
    } catch {
      setPrivacyNote("PERMISSION CANCELLED · SCREEN REMAINS PRIVATE");
    }
  }, [stopSharing]);

  const togglePause = useCallback(async () => {
    const nextPaused = !paused;
    setPaused(nextPaused);
    setPrivacyNote(nextPaused ? "PAUSED · CAPTURE SUSPENDED" : "LIVE · EXPLICIT SCREEN SHARE ACTIVE");
    await setScreenConsent(sharing, nextPaused, "webrtc").catch(() => {});
  }, [paused, sharing]);

  const handleQuickAnalyze = async (question: string) => {
    setBusy(true);
    try {
      const frame = captureBase64();
      const res = await analyzeScreenFrame(question, frame, !frame);
      onAnalysisResult(question, res.analysis);
    } catch (e) {
      onAnalysisResult(question, e instanceof Error ? e.message : "Screen analysis failed.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="space-y-3">
      {/* Privacy & Recording Status Banner */}
      <div
        className={`flex items-center justify-between rounded border px-3 py-2 font-display text-[10px] tracking-[0.2em] ${
          sharing && !paused
            ? "border-red-500/50 bg-red-500/10 text-red-300"
            : paused
              ? "border-amber-400/50 bg-amber-400/10 text-amber-300"
              : "border-hud-cyan/30 bg-hud-cyan/5 text-hud-cyan/70"
        }`}
      >
        <span className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              sharing && !paused ? "bg-red-500 animate-ping" : paused ? "bg-amber-400" : "bg-hud-cyan/40"
            }`}
          />
          {privacyNote}
        </span>
        <div className="flex items-center gap-1.5">
          {!sharing ? (
            <button
              onClick={startSharing}
              className="flex items-center gap-1 rounded border border-hud-cyan/60 bg-hud-cyan/15 px-2.5 py-1 text-hud-cyan hover:bg-hud-cyan/25"
            >
              <Monitor className="h-3 w-3" /> SHARE SCREEN
            </button>
          ) : (
            <>
              <button
                onClick={togglePause}
                className="flex items-center gap-1 rounded border border-amber-400/50 px-2 py-1 text-amber-300 hover:bg-amber-400/15"
              >
                {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                {paused ? "RESUME" : "PAUSE"}
              </button>
              <button
                onClick={stopSharing}
                className="flex items-center gap-1 rounded border border-red-500/60 bg-red-500/15 px-2 py-1 text-red-300 hover:bg-red-500/25"
              >
                <MonitorOff className="h-3 w-3" /> STOP
              </button>
            </>
          )}
        </div>
      </div>

      {/* Live Preview */}
      <div className="relative aspect-video w-full overflow-hidden rounded border border-hud-cyan/25 bg-black/70">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`h-full w-full object-contain ${!sharing || paused ? "opacity-25" : "opacity-100"}`}
        />
        {!sharing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center p-4">
            <Monitor className="h-8 w-8 text-hud-cyan/40" />
            <div className="font-display text-[10px] tracking-[0.25em] text-hud-cyan/60">
              CLICK "SHARE SCREEN" TO GRANT EXPLICIT SCREEN AWARENESS
            </div>
          </div>
        )}
      </div>

      {/* One-Click Vision Actions */}
      <div className="grid grid-cols-2 gap-2">
        <button
          disabled={busy || (!sharing && false)}
          onClick={() => handleQuickAnalyze("Explain what is currently displayed on my screen.")}
          className="flex items-center justify-center gap-1.5 rounded border border-hud-cyan/40 bg-hud-cyan/10 py-2 font-display text-[10px] tracking-widest text-hud-cyan hover:bg-hud-cyan/20 disabled:opacity-40"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {busy ? "ANALYZING..." : "EXPLAIN SCREEN"}
        </button>
        <button
          disabled={busy}
          onClick={() => handleQuickAnalyze("Read any visible code or error messages on my screen and explain how to fix them.")}
          className="flex items-center justify-center gap-1.5 rounded border border-hud-blue/40 bg-hud-blue/10 py-2 font-display text-[10px] tracking-widest text-hud-cyan hover:bg-hud-blue/20 disabled:opacity-40"
        >
          <Bug className="h-3.5 w-3.5" />
          DEBUG SCREEN ERROR
        </button>
      </div>
    </div>
  );
}
