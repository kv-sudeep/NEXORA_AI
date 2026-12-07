/**
 * use-realtime-companion.ts — Real-Time Voice Conversation, WebRTC, VAD & Barge-In Hook
 * Supports:
 *  1) OpenAI Realtime API via WebRTC (when OPENAI_API_KEY is configured server-side)
 *  2) Low-latency continuous Web Speech + Gemini/Ollama streaming loop with real-time interruption
 *     and speech-envelope lip-sync driving Avatar3D.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  converseWithCompanion,
  createRealtimeSession,
  type Citation,
  type PendingApproval,
  type TaskStep,
} from "@/lib/companion_api";
import type { AvatarState } from "@/components/companion/Avatar3D";

export interface CompanionTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  model?: string;
  steps?: TaskStep[];
  citations?: Citation[];
  timestamp: string;
}

export function useRealtimeCompanion(options: {
  getScreenFrame: () => string | null;
  isScreenActive: () => boolean;
  provider: string;
  language: string;
  selectedVoiceName: string;
  continuousMode: boolean;
  wakeWordOnly: boolean;
}) {
  const [turns, setTurns] = useState<CompanionTurn[]>([
    {
      id: "welcome-1",
      role: "assistant",
      text: "NEXORA Live Companion online. Speak naturally, share your screen, or assign a desktop or web task.",
      model: "system",
      timestamp: new Date().toISOString(),
    },
  ]);
  const [avatarState, setAvatarState] = useState<AvatarState>("idle");
  const [interimText, setInterimText] = useState("");
  const [activeSteps, setActiveSteps] = useState<TaskStep[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<PendingApproval[]>([]);
  const [webrtcConnected, setWebrtcConnected] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [micPermission, setMicPermission] = useState<"unknown" | "granted" | "denied">("unknown");

  // Mutable ref read at 60fps by Three.js Avatar3D for true lip synchronization
  const speechLevelRef = useRef<number>(0);
  const lipDecayRafRef = useRef<number>(0);
  const recognitionRef = useRef<any>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const speakingPulseTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load browser TTS voices
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const loadVoices = () => setAvailableVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  // Interrupt current speaking or in-flight AI request (Barge-In)
  const interruptSpeech = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (speakingPulseTimerRef.current) {
      clearInterval(speakingPulseTimerRef.current);
      speakingPulseTimerRef.current = null;
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    speechLevelRef.current = 0;
    setAvatarState("idle");
  }, []);

  // Speak response with syllable-synchronized lip envelope
  const speakResponse = useCallback(
    (text: string): Promise<void> => {
      return new Promise((resolve) => {
        if (typeof window === "undefined" || !("speechSynthesis" in window)) {
          resolve();
          return;
        }
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = options.language || "en-US";
        const voice = availableVoices.find((v) => v.name === options.selectedVoiceName);
        if (voice) utter.voice = voice;
        utter.rate = 1.03;

        let lastWordPulse = 0;
        utter.onstart = () => {
          setAvatarState("speaking");
          speakingPulseTimerRef.current = setInterval(() => {
            const ageMs = Date.now() - lastWordPulse;
            if (ageMs < 190) {
              // Modulate mouth open/close during spoken syllable
              speechLevelRef.current = 0.55 + Math.abs(Math.sin(Date.now() * 0.028)) * 0.42;
            } else {
              // Micro cadence fallback between boundary events
              speechLevelRef.current = 0.22 + Math.abs(Math.sin(Date.now() * 0.02)) * 0.38;
            }
          }, 30);
        };

        utter.onboundary = () => {
          lastWordPulse = Date.now();
          speechLevelRef.current = 0.92;
        };

        const cleanup = () => {
          if (speakingPulseTimerRef.current) {
            clearInterval(speakingPulseTimerRef.current);
            speakingPulseTimerRef.current = null;
          }
          speechLevelRef.current = 0;
          setAvatarState("idle");
          resolve();
        };

        utter.onend = cleanup;
        utter.onerror = cleanup;
        window.speechSynthesis.speak(utter);
      });
    },
    [availableVoices, options.language, options.selectedVoiceName],
  );

  // Send text / voice transcript to NEXORA Orchestrator
  const sendTurn = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean) return;

      // Wake word filter if enabled
      if (options.wakeWordOnly && !/\b(nexora|jarvis)\b/i.test(clean)) {
        return;
      }

      interruptSpeech();
      setAvatarState("thinking");
      setVoiceError(null);

      const userTurn: CompanionTurn = {
        id: `u-${Date.now()}`,
        role: "user",
        text: clean,
        timestamp: new Date().toISOString(),
      };
      setTurns((prev) => [...prev, userTurn]);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const frame = options.isScreenActive() ? options.getScreenFrame() : null;
        const res = await converseWithCompanion(
          {
            message: clean,
            screen_frame_b64: frame,
            provider: options.provider,
            language: options.language,
            explicit_screen_consent: options.isScreenActive(),
          },
          controller.signal,
        );

        if (res.steps) setActiveSteps(res.steps);
        if (res.pending_approval) {
          setPendingApprovals((prev) => [res.pending_approval!, ...prev]);
        }

        const aiTurn: CompanionTurn = {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: res.reply,
          model: res.model,
          steps: res.steps,
          citations: res.citations,
          timestamp: res.timestamp || new Date().toISOString(),
        };
        setTurns((prev) => [...prev, aiTurn]);
        await speakResponse(res.reply);
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        const msg = err instanceof Error ? err.message : "Conversation error.";
        setVoiceError(msg);
        setAvatarState("error");
      }
    },
    [interruptSpeech, options, speakResponse],
  );

  // Start / Stop Web Speech API Microphone with Barge-in
  const startMicConversation = useCallback(async () => {
    interruptSpeech(); // Barge-in if currently speaking!
    setVoiceError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicPermission("granted");
    } catch {
      setMicPermission("denied");
      setVoiceError("Microphone permission denied. Allow mic access in browser settings.");
      setAvatarState("error");
      return;
    }

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceError("Browser SpeechRecognition unavailable — type commands below or use OpenAI WebRTC.");
      return;
    }

    const rec = new SpeechRec();
    recognitionRef.current = rec;
    rec.lang = options.language || "en-US";
    rec.interimResults = true;
    rec.continuous = options.continuousMode;

    rec.onstart = () => setAvatarState("listening");
    rec.onresult = (event: any) => {
      let interim = "";
      let finalChunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) finalChunk += res[0].transcript;
        else interim += res[0].transcript;
      }
      setInterimText(interim);
      if (finalChunk.trim()) {
        setInterimText("");
        // Interrupt speech immediately if user spoke over NEXORA
        if (typeof window !== "undefined" && window.speechSynthesis?.speaking) {
          interruptSpeech();
        }
        sendTurn(finalChunk.trim());
      }
    };
    rec.onerror = (ev: any) => {
      if (ev.error === "not-allowed") {
        setMicPermission("denied");
        setVoiceError("Microphone access denied.");
        setAvatarState("error");
      }
    };
    rec.onend = () => {
      setAvatarState((prev) => (prev === "listening" ? "idle" : prev));
    };
    rec.start();
  }, [interruptSpeech, options.continuousMode, options.language, sendTurn]);

  const stopMicConversation = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {}
    setInterimText("");
    setAvatarState("idle");
  }, []);

  // Optional OpenAI Realtime WebRTC session connection
  const connectOpenAIWebRTC = useCallback(async () => {
    setVoiceError(null);
    const sessionRes = await createRealtimeSession("verse");
    if (!sessionRes.success || !sessionRes.session?.client_secret?.value) {
      setVoiceError(sessionRes.message || "OpenAI Realtime key not configured; using built-in voice mode.");
      return false;
    }

    try {
      const token = sessionRes.session.client_secret.value;
      const pc = new RTCPeerConnection();
      pcRef.current = pc;

      const audioEl = document.createElement("audio");
      audioEl.autoplay = true;
      audioElRef.current = audioEl;

      pc.ontrack = (event) => {
        const [remoteStream] = event.streams;
        audioEl.srcObject = remoteStream;
        // Drive 3D lip-sync directly from remote WebRTC audio stream via Web Audio AnalyserNode
        try {
          const ctx = new AudioContext();
          const src = ctx.createMediaStreamSource(remoteStream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          const pump = () => {
            analyser.getByteFrequencyData(data);
            const avg = data.reduce((a, b) => a + b, 0) / Math.max(1, data.length);
            const norm = Math.min(1, avg / 95);
            speechLevelRef.current = norm;
            setAvatarState(norm > 0.08 ? "speaking" : "listening");
            lipDecayRafRef.current = requestAnimationFrame(pump);
          };
          pump();
        } catch {}
      };

      const ms = await navigator.mediaDevices.getUserMedia({ audio: true });
      ms.getTracks().forEach((track) => pc.addTrack(track, ms));
      const dc = pc.createDataChannel("oai-events");
      dc.onmessage = (msgEvent) => {
        try {
          const ev = JSON.parse(msgEvent.data);
          if (ev.type === "response.audio_transcript.done" && ev.transcript) {
            setTurns((prev) => [
              ...prev,
              { id: `rt-${Date.now()}`, role: "assistant", text: ev.transcript, model: "openai-realtime", timestamp: new Date().toISOString() },
            ]);
          }
        } catch {}
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      const sdpRes = await fetch(`https://api.openai.com/v1/realtime?model=${sessionRes.model || "gpt-4o-realtime-preview"}`, {
        method: "POST",
        body: offer.sdp,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/sdp",
        },
      });
      const answerSdp = await sdpRes.text();
      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });
      setWebrtcConnected(true);
      setAvatarState("listening");
      return true;
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : "WebRTC connection failed.");
      return false;
    }
  }, []);

  const disconnectWebRTC = useCallback(() => {
    cancelAnimationFrame(lipDecayRafRef.current);
    pcRef.current?.close();
    pcRef.current = null;
    setWebrtcConnected(false);
    speechLevelRef.current = 0;
    setAvatarState("idle");
  }, []);

  useEffect(() => {
    return () => {
      interruptSpeech();
      stopMicConversation();
      disconnectWebRTC();
    };
  }, [interruptSpeech, stopMicConversation, disconnectWebRTC]);

  return {
    turns,
    avatarState,
    setAvatarState,
    interimText,
    activeSteps,
    setActiveSteps,
    pendingApprovals,
    setPendingApprovals,
    webrtcConnected,
    voiceError,
    availableVoices,
    micPermission,
    speechLevelRef,
    sendTurn,
    interruptSpeech,
    startMicConversation,
    stopMicConversation,
    connectOpenAIWebRTC,
    disconnectWebRTC,
  };
}
