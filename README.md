# NEXORA AI — Autonomous Holographic Desktop OS & Intelligence Command Center

> **Version:** 2.0.0  
> **Architecture:** Multimodal Full-Stack Ecosystem (React 19 + TanStack Start + Flask 3.0 + Supabase + Native Python Engines)  
> **Author & Security Classification:** Single-Owner Level-5 Biometric Clearance  
> **Design Language:** Stark-Inspired Cyberpunk Holographic HUD (Orbitron / Share Tech Mono / OKLCH Glows)

---

## 🌟 Executive Overview

**NEXORA AI** (formerly JARVIS 2.0) is a next-generation, local-first autonomous desktop AI assistant and multi-subsystem operating environment. Built to bridge advanced artificial intelligence with native operating system controls, NEXORA AI operates both as an intelligent conversational partner and as a hardware-bound command center.

It unifies seven primary capabilities into a cohesive, privacy-centric interface:
1. **Biometric Multi-Factor Security Gate:** Hardware-locked single-owner authentication (WMIC hardware fingerprinting, salted SHA-256 PIN, MFCC voice biometrics, and TOTP MFA) backed by an automated 5-stage Intruder Alert Protocol.
2. **Autonomous Multi-Agent AI Brain:** Google Gemini 1.5/2.0 neural core coupled with local offline NLP fallbacks, persistent long-term memory, an interactive knowledge graph, emotional acoustic tone adaptation, and an explainable 7-step reasoning trace drawer.
3. **Professional Non-Linear Video Editing Studio (NLE):** Multitrack timeline ($V_1–V_3, A_1–A_3, T_1$), clean-room lossless stream-copy processing (GOP-aligned zero-reencode cutting), FFmpeg hardware-accelerated rendering (NVENC/QSV), AI scene & silence ripple cuts, subtitle burn-in across 10 languages, and programmatic motion graphics templates.
4. **News & Live TV Intelligence:** Live RSS aggregator covering World, Tech, Business, Science, and Sports, paired with a 24/7 YouTube Live News TV streaming engine across 10 Indian and global languages.
5. **Windows OS Automation & Hardware Control:** Direct OS hooks for volume, display brightness, screen flashlight, Wi-Fi hotspot management, application lifecycle control, emergency SOS dispatches, and Windows toast notifications.
6. **Futuristic Holographic HUD:** Cyberpunk 3D visualizer using Three.js and OKLCH color palettes, live telemetry gauges (CPU, RAM, Core Temperature), audio spectrum waveforms, radar sweeps, and continuous hands-free voice control (`"Hey Nexora"`).
7. **3D Arcade Gaming Platform:** Integrated gaming launcher containing 20 3D arcade games spanning Action, Racing, Sports, Simulation, Strategy, and Puzzle genres.

---

## 🏛 System Architecture & Topology

```
+─────────────────────────────────────────────────────────────────────────────────────────────+
|                                    NEXORA AI ECOSYSTEM                                      |
+─────────────────────────────────────────────────────────────────────────────────────────────+
                                               │
               ┌───────────────────────────────┴───────────────────────────────┐
               ▼                                                               ▼
+─────────────────────────────+                                 +─────────────────────────────+
|    CLIENT LAYER (Browser)   |                                 |   BACKEND RUNTIME (Python)  |
|  React 19 + TanStack Start  |                                 |   Flask 3.0 + JWT + WSGI    |
+─────────────────────────────+                                 +─────────────────────────────+
| • Holographic Cyberpunk HUD |        HTTP REST / SSE          | • Security & Intruder Gate  |
| • 3D Core Canvas (Three.js) | <─────────────────────────────> | • Multi-Agent AI Brain      |
| • Web Speech API Engine     |         /api/jarvis/*           | • Video Studio Engine       |
| • NLE Timeline & Inspector  |                                 | • News Intelligence Module  |
| • Supabase Client (Auth/RLS)|                                 | • Windows OS Control Engine |
+─────────────────────────────+                                 +─────────────────────────────+
               │                                                               │
               │                                            ┌──────────────────┴──────────────┐
               ▼                                            ▼                                 ▼
+─────────────────────────────+              +─────────────────────────────+   +─────────────────────────────+
|   CLOUD PERSISTENCE LAYER   |              |     LOCAL HARDWARE LAYER    |   |     EXTERNAL AI SERVICES    |
|   Supabase / Lovable Cloud  |              |    Windows 10/11 Win32/WMI  |   |    Google Generative AI     |
+─────────────────────────────+              +─────────────────────────────+   +─────────────────────────────+
| • auth_attempts & audit_log |              | • WMIC CPU / MB / Disk HWID |   | • Gemini Flash Neural Core  |
| • intruder_events & photos  |              | • Native FFmpeg / FFprobe   |   | • Groq / Local NLP Fallback |
| • sessions & devices        |              | • PyAutoGUI / pywin32 / WMI |   | • Twilio SMS / WhatsApp API |
| • Row-Level Security (RLS)  |              | • Microphone & Audio Device |   | • SMTP Gmail Alert Gateway  |
+─────────────────────────────+              +─────────────────────────────+   +─────────────────────────────+
```

---

## 📁 Repository Directory Structure

```
D:\NEXORA_AI\
├── LICENSE                                 # MIT Open Source License
├── README.md                               # Root Project Architectural Blueprint
└── JARVIS_ASSIS/                           # Primary Application Root
    ├── .env                                # Frontend Environment Configuration (Supabase Keys)
    ├── .gitignore                          # Git Exclusions
    ├── .prettierrc / .prettierignore       # Code Formatting Configurations
    ├── bunfig.toml / bun.lockb             # Bun Package Manager Locks (Optional)
    ├── components.json                     # shadcn/ui Component Manifest
    ├── eslint.config.js                    # ESLint Configuration
    ├── package.json                        # Frontend Dependencies & Scripts (React 19, TanStack)
    ├── tsconfig.json                       # TypeScript Configuration
    ├── vite.config.ts                      # Vite 5 / Tailwind CSS 4 / TanStack Start Config
    ├── wrangler.jsonc                      # Cloudflare Workers Deployment Config
    │
    ├── documentation/                      # Specialized Engineering Guides
    │   ├── api.md                          # Video Studio REST API Reference
    │   ├── architecture.md                 # Multitrack Timeline & NLE Engine Architecture
    │   ├── integration.md                  # Open-Source Integrations (OpenCut, LosslessCut, Concat, Remotion)
    │   ├── setup.md                        # Step-by-Step Installation & Dev Environment Guide
    │   └── troubleshooting.md              # Troubleshooting & Hardware Acceleration Fixes
    │
    ├── backend/                            # Python 3.10+ Backend Server
    │   ├── app.py                          # Flask Entry Point, JWT Handlers & Boot Validation
    │   ├── requirements.txt                # Python Dependencies (OpenCV, Dlib, MediaPipe, Librosa, etc.)
    │   ├── .env.example                    # Sample Backend Environment Variables
    │   │
    │   ├── adapters/                       # Service Decoupling & Adapters
    │   │   ├── __init__.py
    │   │   └── concat_adapter.py           # Concat JSON-RPC & MCP Tool Execution Adapter
    │   │
    │   ├── brain/                          # Autonomous AI Brain & Multi-Agent Subsystem
    │   │   ├── __init__.py
    │   │   ├── agents.py                   # Multi-Agent Orchestrator (System, Research, Media, Security)
    │   │   ├── emotion.py                  # Text & Acoustic Emotion / Sentiment Classifier
    │   │   ├── explainable.py              # 7-Step Explainable AI Reasoning Trace Generator
    │   │   ├── intent.py                   # Habit & Intent Prediction Machine
    │   │   ├── knowledge_graph.py          # Entity & Relationship Knowledge Graph Engine
    │   │   ├── memory.py                   # Long-Term Facts & Rolling Context Memory Manager
    │   │   ├── personality.py              # Persona Customization Engine (NEXORA AI, FRIDAY, KITT, Sara)
    │   │   └── reminders.py                # Smart Reminders & Natural Language Scheduler
    │   │
    │   ├── data/                           # Runtime Persistence Store
    │   │   ├── contacts.json               # Contact Address Book (Mom, Dad, Work, etc.)
    │   │   ├── incidents.log               # Timestamped Intruder Security Log
    │   │   ├── intents.json                # User Command Frequencies & Habits
    │   │   ├── knowledge_graph.json        # Nodes, Types, and Directed Edges
    │   │   ├── memory.json                 # User Facts, Preferences & Conversation History
    │   │   ├── nicknames.json              # Nickname-to-Contact Mappings
    │   │   ├── reminders.json              # Active and Due Reminders
    │   │   ├── intruder_snapshots/         # Webcam JPEGs of Unauthorized Intruders
    │   │   ├── video_projects/             # JSON Multitrack Timeline Project Manifests
    │   │   └── voice_samples/              # Owner Enrollment WAV & MFCC Reference Files
    │   │
    │   ├── modules/                        # Specialized Domain Engines
    │   │   ├── news_intelligence/          # News Aggregation & YouTube Live TV
    │   │   │   ├── __init__.py
    │   │   │   ├── channel_registry.py     # 10-Language News Channel Directory
    │   │   │   ├── news_aggregator.py      # RSS Feed Engine & Audio Briefing Summarizer
    │   │   │   └── youtube_api.py          # YouTube Data API v3 Live Stream Resolver
    │   │   │
    │   │   └── video_engine/               # Professional NLE Media Processing Engines
    │   │       ├── __init__.py
    │   │       ├── ai_analysis.py          # Visual Scene Change & Audio Silence Detectors
    │   │       ├── audio_studio.py         # Waveform Peaks, EBU R128 Normalization & TTS
    │   │       ├── drive_indexer.py        # Recursive Drive Asset Discovery & Search
    │   │       ├── ffmpeg_engine.py        # Core FFmpeg & FFprobe Process Controller
    │   │       ├── lossless_engine.py      # Zero-Reencode Stream-Copy Trim & Concat
    │   │       ├── remotion_generator.py   # Parameterized Motion Graphics & Title Engine
    │   │       ├── subtitle_service.py     # Audio Transcription, SRT Formatter & Burn-in
    │   │       ├── timeline_compositor.py  # Multitrack filter_complex Execution Graph Generator
    │   │       ├── timeline_service.py     # Project CRUD, Versioning & Auto-save
    │   │       ├── video_editor.py         # High-Level Video Operations (Crop, Speed, Filter)
    │   │       └── video_exporter.py       # Threaded Background Render Worker Queue
    │   │
    │   ├── routes/                         # Flask API Blueprint Handlers
    │   │   ├── __init__.py
    │   │   ├── auth_routes.py              # /api/auth/* (Login, Voice Setup, JWT, Status)
    │   │   ├── jarvis_routes.py            # /api/jarvis/* (AI Chat, Files, Contacts, Status)
    │   │   ├── news_routes.py              # /api/jarvis/news/* (RSS, Live Channels, Briefings)
    │   │   └── video_routes.py             # /api/jarvis/video/* (NLE, Lossless, Render, AI)
    │   │
    │   ├── security/                       # Security & Biometrics Architecture
    │   │   ├── __init__.py
    │   │   ├── auth.py                     # PIN Hashing with Hardware Salt & Setup Validation
    │   │   ├── cloud_sync.py               # Supabase Cloud Audit & Intruder Event Mirror
    │   │   ├── face_recognition.py         # 128-d Biometric Face Landmark Verification
    │   │   ├── hardware.py                 # WMIC Query & Machine Fingerprint Calculation
    │   │   ├── intruder.py                 # 5-Stage Automated Intruder Lockout Protocol
    │   │   ├── speaker_id.py               # Voice Biometric Cosine Similarity Matching
    │   │   ├── supabase_client.py          # Supabase Python SDK Client Wrapper
    │   │   └── voice.py                    # PyAudio / SoundDevice 4-Second Voice Capture
    │   │
    │   ├── system/                         # Windows Operating System Control Layer
    │   │   ├── __init__.py
    │   │   ├── app_manager.py              # Windows App Launching & Process Termination
    │   │   ├── automation.py               # Emergency SOS, Gesture Commands & Habits
    │   │   ├── hardware_controls.py        # Brightness, Master Volume, Mute, Wi-Fi Hotspot
    │   │   ├── screen_tools.py             # Screenshots, Screen Recording Buffer & Clipboard
    │   │   └── wellbeing.py                # Digital Wellbeing & WinRT Native Toast Notifiers
    │   │
    │   └── tests/                          # Automated Pytest Suite (45 Passing Tests)
    │       ├── __init__.py
    │       ├── test_auth.py                # Auth, PIN Hashing & JWT Tests
    │       ├── test_brain.py               # Brain, Knowledge Graph & Agent Tests
    │       ├── test_hardware.py            # Hardware Fingerprint & Salt Tests
    │       ├── test_intruder.py            # Intruder Capture & Protocol Tests
    │       └── test_video_studio.py        # Lossless, Compositor & Export Engine Tests
    │
    ├── src/                                # Frontend Source Code (React 19 + TypeScript)
    │   ├── router.tsx                      # TanStack Router Instance
    │   ├── routeTree.gen.ts                # Auto-Generated TanStack Route Tree
    │   ├── styles.css                      # Global Tailwind CSS 4 & Cyberpunk HUD Tokens
    │   │
    │   ├── components/
    │   │   ├── jarvis/                     # Holographic HUD & Security UI Components
    │   │   │   ├── AssistantPanel.tsx      # Main Voice/Text Interactive Assistant & Trace
    │   │   │   ├── AuthContext.tsx         # Security Session Provider
    │   │   │   ├── AuthScreen.tsx          # Boot Screen, Face/PIN Verification & Enrollment
    │   │   │   ├── Background.tsx          # Cyberpunk Scanlines & Holographic Grid Background
    │   │   │   ├── BottomNav.tsx           # Floating HUD Route Navigation Toolbar
    │   │   │   ├── HudShell.tsx            # Standard Orbitron Framed Window Shell
    │   │   │   ├── IronHelmet.tsx          # 3D Cyberpunk Wireframe Helmet Visualizer
    │   │   │   ├── JarvisCore.tsx          # Rotating Holographic Arc Reactor Core Sphere
    │   │   │   ├── MemoryViewer.tsx        # Facts & Preferences Inspector Modal
    │   │   │   ├── Panel.tsx               # Neon Glassmorphism Card Containers
    │   │   │   ├── PersonalitySelector.tsx # Persona Switcher (NEXORA AI, FRIDAY, KITT)
    │   │   │   ├── Radar.tsx               # Circular Sweep Radar Animation
    │   │   │   ├── StarkTower.tsx          # Environmental Location & Telemetry Monitor
    │   │   │   ├── VideoEditor.tsx         # Single-File Quick HUD Video Tool
    │   │   │   ├── VideoStudio.tsx         # Video Studio Entry & HUD Mode Switcher
    │   │   │   └── Waveform.tsx            # Live Audio Frequency Waveform Visualizer
    │   │   │
    │   │   ├── ui/                         # Reusable Primitive Components (Radix UI)
    │   │   │   └── [40+ components: button, dialog, slider, tabs, tooltip, etc.]
    │   │   │
    │   │   └── video-studio/               # Professional NLE Workspace Components
    │   │       ├── api.ts                  # REST API Client for Video Engine
    │   │       ├── types.ts                # Timeline, Clip, Track, and Render Data Models
    │   │       ├── VideoStudioWorkspace.tsx# Master Studio Layout & Keyboard Dispatcher
    │   │       ├── StudioNavbar.tsx        # Project Name, Aspect Ratio, Undo/Redo & Save
    │   │       ├── StudioSidebar.tsx       # 14 Tools: Media, Text, Audio, Captions, AI
    │   │       ├── StudioPreview.tsx       # HTML5 Canvas Player, Guides & Timecode
    │   │       ├── StudioTimeline.tsx      # Multitrack Timeline ($V_1-V_3, A_1-A_3, T_1$)
    │   │       ├── StudioInspector.tsx     # Context Transforms, Volume, Grading, Subtitles
    │   │       ├── StudioStatusBar.tsx     # Hardware Telemetry, CPU/GPU & Render Progress
    │   │       ├── AIStudioBot.tsx         # Contextual Video Co-Pilot Chat Drawer
    │   │       ├── DysonPhotoStudio.tsx    # Asset Previewer & Aspect Ratio Adjuster
    │   │       └── modals/
    │   │           ├── AIAssistantModal.tsx# AI Plan & Prompt Generator
    │   │           ├── ExportModal.tsx     # Resolution, Codec, Bitrate & NVENC Settings
    │   │           ├── LosslessModal.tsx   # Instant Zero-Reencode Stream-Copy Tool
    │   │           └── MediaPickerModal.tsx# Local Drive Asset Browser & Importer
    │   │
    │   ├── hooks/                          # Custom React Hooks
    │   │   ├── use-clock.ts                # Live Clocks, Timestamps & Simulated Metrics
    │   │   ├── use-jarvis-brain.ts         # Memory, Persona, Emotion & Trace State
    │   │   ├── use-jarvis-session.ts       # Authentication Session, User State & Signout
    │   │   ├── use-mobile.tsx              # Viewport Width Detection
    │   │   ├── use-video-editor.ts         # Quick Video Editor State
    │   │   └── use-voice-assistant.ts      # Web Speech Recognition, Wake Word & TTS
    │   │
    │   ├── integrations/supabase/          # Supabase Cloud Client & Types
    │   │   ├── auth-middleware.ts          # Route Protection & Session Validation
    │   │   ├── client.ts                   # Browser Supabase Client
    │   │   ├── client.server.ts            # SSR Server Supabase Client
    │   │   └── types.ts                    # PostgreSQL Schema TypeScript Definitions
    │   │
    │   ├── lib/                            # Frontend Utilities & Crypto
    │   │   ├── auth_api.ts                 # Python Backend Auth HTTP Client
    │   │   ├── utils.ts                    # Tailwind CSS Class Merging (`cn`)
    │   │   └── jarvis/
    │   │       ├── auth.functions.ts       # PIN, TOTP & Email OTP Verification Handlers
    │   │       ├── crypto.ts               # Web Crypto SHA-256 Hashing & Backup Codes
    │   │       ├── fingerprint.ts          # Canvas, WebGL & Audio Browser Fingerprinting
    │   │       ├── owner.functions.ts      # Owner Registration & Status Queries
    │   │       ├── totp.functions.ts       # RFC 6238 TOTP Secret Generation & QR Codes
    │   │       └── types.ts                # Shared Owner, Session & Audit Types
    │   │
    │   └── routes/                         # Application Pages (File-System Routing)
    │       ├── __root.tsx                  # Global App Layout, Fonts, Providers & Auth Check
    │       ├── index.tsx                   # Main Holographic HUD & Command Center (`/`)
    │       ├── auth.tsx                    # Multi-Factor Owner Authentication (`/auth`)
    │       ├── security.tsx                # Owner Security Command & Audit Dashboard (`/security`)
    │       ├── video-studio.tsx            # Professional Video Studio NLE (`/video-studio`)
    │       ├── video-editor.tsx            # Legacy Quick Video Tools (`/video-editor`)
    │       ├── news.tsx                    # News Intelligence & YouTube Live TV (`/news`)
    │       ├── files.tsx                   # System Drive File Explorer & Media Player (`/files`)
    │       ├── games.tsx                   # 3D Arcade Platform Launcher (`/games`)
    │       └── game.$gameId.tsx            # Individual 3D Game Player Screen (`/game/:gameId`)
    │
    └── supabase/                           # PostgreSQL Migrations & Configuration
        ├── config.toml                     # Supabase CLI Project Configuration
        └── migrations/
            ├── 20260423064002_*.sql        # Initial Schema (owners, auth_attempts, audit_log, intruder_events)
            └── 20260423064028_*.sql        # Security Extensions, Sessions & Device Fingerprints
```

---

## 🔬 Deep Dive: Subsystems & Capabilities

### 1. Biometric & Multi-Factor Security Gate

NEXORA AI is engineered with a **Zero-Trust Single-Owner Security Model**. Only one authorized individual can own the installation. Any secondary attempt to initialize an owner is rejected.

#### 4-Factor Authentication Stack
1. **Hardware Fingerprint (Factor 1):** The backend queries Windows Management Instrumentation (WMIC) to read:
   - CPU Processor ID (`wmic cpu get ProcessorId`)
   - Motherboard Serial Number (`wmic baseboard get SerialNumber`)
   - Primary MAC Address (`uuid.getnode()`)
   - Disk Drive Serial Number (`wmic diskdrive get SerialNumber`)  
   These values are normalized into `NEXORA_AI|CPU:...|MB:...|MAC:...|DISK:...` and hashed with **SHA-256**. If the application folder is copied to another machine, the fingerprint check fails immediately.
2. **Hardware-Salted Owner PIN (Factor 2):** The owner sets a numerical PIN (4–8 digits). The PIN is never stored as plaintext; it is salted using the machine's unique hardware fingerprint and hashed via SHA-256.
3. **Acoustic Voice Biometrics (Factor 3):** During enrollment, the owner speaks an authorization phrase. The backend records audio via `sounddevice`, computes a 13-dimensional **Mel-Frequency Cepstral Coefficients (MFCC)** matrix via `librosa`, and stores the reference mean vector. On login, the user's voice must match with cosine similarity $\ge 0.95$.
4. **Time-Based One-Time Password (TOTP) / Email OTP (Factor 4):** Standard RFC 6238 TOTP generated via `otplib` and displayed via QR code for Google Authenticator / 1Password, plus SMTP-dispatched 6-digit email OTP.

#### 5-Stage Automated Intruder Lockout Protocol
If three consecutive authentication attempts fail, NEXORA AI silently initiates a lockdown:
1. 📸 **Silent Webcam Snapshot:** Captures high-resolution frame(s) using OpenCV (`cv2.VideoCapture`) without showing a camera window.
2. 📝 **Incident Logging:** Appends timestamp, machine state, and attempt details to `data/incidents.log` and mirrors the event to Lovable Cloud (`intruder_events` table).
3. 📱 **Twilio Dispatch:** Dispatches an emergency SMS and WhatsApp message to the owner's configured mobile number.
4. 📧 **SMTP Email Dispatch:** Sends an alert email with the intruder's photo attachment directly to the owner.
5. 🔒 **System Lockdown:** Invokes Windows API `user32.dll!LockWorkStation` to lock the PC and puts the monitor to sleep.

---

### 2. Autonomous AI Brain & Multi-Agent Orchestrator

The intelligence layer resides in `backend/brain/` and coordinates all cognitive and reasoning functions:

* **Personality Matrix (`personality.py`):** Dynamically switches behavioral prompts, speech pitch, speech speed, and conversational formality:
  - **NEXORA AI:** Primary core. Formal, witty, highly intelligent, impeccably polite (*"Good day, Sir. Systems online."*).
  - **FRIDAY:** Tactical operations core. Direct, crisp, tactical, calm efficiency.
  - **KITT:** Cybernetic advisor. Highly protective, structured, logical.
  - **Sara:** Personal assistant. Warm, calm, concise.
  - **Custom:** Fully user-defined parameters.
* **Persistent Knowledge Graph (`knowledge_graph.py`):** Maintains a graph of nodes (Entities, Places, Hardware, Users) and directional relations (`SERVES`, `LOCATED_AT`, `BUILT`). Stored in `data/knowledge_graph.json`.
* **Hierarchical Memory Manager (`memory.py`):**
  - **Long-Term Facts:** Automatically stores facts (e.g. *favorite hero*, *project directory*, *contacts*) in `data/memory.json`.
  - **Rolling Short-Term Memory:** Retains the last 10 conversation turns to provide natural context for follow-up questions.
* **Emotion & Acoustic Sentiment Analyzer (`emotion.py`):** Scans incoming text and acoustic dynamics for urgency, positive sentiment, or frustration. Adjusts response tone automatically (e.g. provides emergency concise answers during high-urgency commands).
* **Explainable AI Reasoning Trace (`explainable.py`):** For every command, the brain generates a 7-step telemetry audit trail:
  1. Input Capture $\to$ 2. Emotion Detection $\to$ 3. Command Classifier $\to$ 4. Multi-Agent Routing $\to$ 5. Memory Retrieval $\to$ 6. Engine Execution $\to$ 7. Output Validation.
* **Smart Reminders Engine (`reminders.py`):** Natural language parsing for time-based reminders (*"Remind me in 20 minutes to check the server"*), stored in `data/reminders.json` with background checking.

---

### 3. Video Studio & Media Processing Engine (NLE)

Located in `backend/modules/video_engine/` and `src/components/video-studio/`, this is a full-featured video editing suite:

#### Technical Design Highlights
* **Multitrack Compositing Architecture:**
  - Video Tracks: $V_1$ (Main Footage), $V_2$ (B-Roll / Cutaways), $V_3$ (Overlays & Titles).
  - Audio Tracks: $A_1$ (Source Audio), $A_2$ (Background Music), $A_3$ (Voiceover / Sound Effects).
  - Text Track: $T_1$ (Subtitles, Lower-Thirds, Captions).
* **Non-Destructive Project Manifests:** Edits are stored as structured JSON manifests in `data/video_projects/` storing clip in/out points, relative timeline offsets, scale/rotation transforms, opacity, brightness/contrast, and audio volume.
* **Clean-Room Lossless Engine (`lossless_engine.py`):**
  - Zero-reencode stream-copy cutting (`-c copy -avoid_negative_ts make_zero -fflags +genpts`).
  - Keyframe / I-frame GOP boundary inspection via `ffprobe` to ensure cut accuracy without video distortion.
  - Stream compatibility verification before merging to prevent container corruptions.
* **Timeline Compositor (`timeline_compositor.py`):** Converts non-destructive multitrack timelines into complex FFmpeg `filter_complex` graphs, handling spatial scaling, PIP overlay positioning, audio ducking, crossfades, and color correction in a single pass.
* **Hardware-Accelerated Export Queue (`video_exporter.py`):** Threaded render workers with live progress parsing (percentage, fps, speed). Supports NVIDIA NVENC (`h264_nvenc`, `hevc_nvenc`), Intel QuickSync, D3D11VA, and CPU fallbacks (`libx264`).
* **AI Video Intelligence:**
  - **Scene Detection:** Detects visual scene cuts via optical luminance differentials.
  - **Silence Trimming:** Scans audio for silence below $-30\text{ dB}$ to automatically perform ripple cuts.
  - **Multilingual Subtitles:** Generates synced SRT subtitles with automated hardcoded burn-in. Supported languages: English, Kannada, Hindi, Tamil, Telugu, Malayalam, Bengali, Marathi, Gujarati, Punjabi.
* **Motion Graphics & Titles (`remotion_generator.py`):** Generates parameterized motion graphics (cinematic titles, lower-thirds with alpha transparency, vertical kinetic text for Shorts/Reels, and branded promo cards).
* **Local Drive Indexer (`drive_indexer.py`):** Recursively indexes connected system drives ($C:$, $D:$, external USB) to let users search and import local video and audio files instantly.
* **Concat Adapter (`concat_adapter.py`):** Exposes clean JSON-RPC socket endpoints and Model Context Protocol (MCP) tool integration.

---

### 4. News & Live TV Intelligence

Located in `backend/modules/news_intelligence/` and `src/routes/news.tsx`:
* **RSS Intelligence Aggregator:** Scrapes and normalizes high-velocity news feeds across Technology, World, Business, Science, Entertainment, and Sports. Includes text summarization and automatic audio briefings.
* **24/7 YouTube Live News TV Streaming:** Real-time channel resolver for national and regional live news streams. Built-in registry covering English (NDTV, India Today, CNN-News18, BBC), Hindi (Aaj Tak, ABP News, Zee News), Kannada (TV9 Kannada, Suvarna News, NewsFirst), Tamil (Polimer, Puthiya Thalaimurai), Telugu (TV9 Telugu, NTV), Malayalam (Asianet), and more.
* **Real-Time Notification Banner:** Displays breaking news alerts and ticker streams directly within the HUD.

---

### 5. Windows OS Automation & System Wellbeing

Located in `backend/system/`:
* **Hardware Controls (`hardware_controls.py`):** Direct Windows PowerShell and Win32 controls for master speaker volume, audio muting, display brightness adjustments, Wi-Fi hotspot initialization (`NEXORA-AI-Hotspot`), and fullscreen white flashlight toggle.
* **Application Management (`app_manager.py`):** Launches desktop applications (Chrome, VS Code, Spotify, Notepad, Calculator, Terminal), brings windows to focus, and terminates processes.
* **Screen Tools (`screen_tools.py`):** Captures high-res desktop screenshots to `Pictures/NEXORA AI Screenshots` and manages screen recording buffers in `Videos/NEXORA AI Recordings`.
* **Digital Wellbeing (`wellbeing.py`):** Tracks workstation screen time and fires native Windows 10/11 toast notifications via WinRT PowerShell APIs (`[Windows.UI.Notifications.ToastNotificationManager]`).
* **Emergency SOS & Gestures (`automation.py`):** Triggers instant SOS alerts across WhatsApp/SMS and locks the workstation upon voice command or mapped keyboard shortcut.

---

### 6. Cyberpunk Holographic HUD Interface

Located in `src/routes/index.tsx` and `src/components/jarvis/`:
* **Visual Aesthetics:** Ultra-futuristic HUD designed with Orbitron typography, cyan-to-blue neon glows (`--hud-cyan`, `--hud-green`), scanline overlays, and glassmorphic panels.
* **Live Hardware Telemetry:** Dynamic dials displaying real-time processor load, RAM consumption, and simulated core thermals.
* **Three.js Visualizations:** Rotating 3D holographic core sphere with orbiting glowing particles (`JarvisCore.tsx`), Iron Helmet wireframe (`IronHelmet.tsx`), and Stark Tower telemetry (`StarkTower.tsx`).
* **Interactive Voice Assistant (`AssistantPanel.tsx`, `use-voice-assistant.ts`):** Continuous speech recognition via the browser Web Speech API, wake word activation (`"Hey Nexora"`), live frequency waveform bars (`Waveform.tsx`), and audio output synthesis.

---

### 7. 3D Gaming Platform

Located in `src/routes/games.tsx` and `src/routes/game.$gameId.tsx`:
* **Arcade Launcher:** Built-in gaming suite featuring 20 titles categorized into Action, Adventure, Racing, Sports, Strategy, Simulation, and Puzzle.
* **Featured Games:** *Open World Adventure*, *Zombie Survival*, *Battle Arena*, *Supercar Racing*, *Motorcycle Racing*, *Flight Simulator*, *3D Chess*, *Tank Battle*, *Tower Defense*, and *Extreme Parkour*.
* **State Management:** Tracks high scores, game ratings, play counters, and difficulty settings in persistent storage.

---

## 📡 Complete REST API Endpoint Reference

### 🔐 1. Authentication & Security Gate (`/api/auth/*`)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/auth/status` | System health, setup status, cloud sync status | No |
| `GET` | `/api/auth/cloud/status` | Diagnostic bridge check for Supabase cloud sync | No |
| `POST` | `/api/auth/setup` | Register owner PIN, security level, and master salt | No (First Run) |
| `POST` | `/api/auth/setup/voice` | Enroll owner voice sample (4-sec microphone record) | No (First Run) |
| `DELETE` | `/api/auth/setup` | Factory reset owner credentials | Master Key |
| `POST` | `/api/auth/login` | Full login (Hardware check + Salted PIN + Voice match) | No |
| `POST` | `/api/auth/logout` | Revoke session and invalidate JWT token | Bearer JWT |
| `GET` | `/api/auth/me` | Fetch active owner profile and security clearance | Bearer JWT |

---

### 🧠 2. AI Brain & System Command (`/api/jarvis/*`)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/jarvis/chat` | Main conversational endpoint (Gemini + Intent + Multi-Agent) |
| `GET` | `/api/jarvis/memory` | Retrieve all persistent memory facts and user preferences |
| `POST` | `/api/jarvis/memory` | Add or update a long-term memory key-value pair |
| `GET` | `/api/jarvis/personality` | Get active persona configuration (NEXORA AI, FRIDAY, etc.) |
| `POST` | `/api/jarvis/personality` | Switch active persona core |
| `GET` | `/api/jarvis/knowledge-graph` | Fetch all nodes and edges in the Knowledge Graph |
| `POST` | `/api/jarvis/biometrics/face` | Verify face image against stored biometric reference |
| `GET` | `/api/jarvis/files` | Explore local directories, drives, and file metadata |
| `POST` | `/api/jarvis/files/open` | Open a local file or folder using native OS default app |
| `POST` | `/api/jarvis/files/write` | Write or create a file in the workspace |
| `GET` | `/api/jarvis/files/read` | Read content of a local text or script file |
| `GET` | `/api/jarvis/contacts` | Retrieve address book contacts |
| `POST` | `/api/jarvis/contacts` | Save new contact (phone, email, WhatsApp) |
| `GET` | `/api/jarvis/status` | Query host telemetry (CPU, RAM, Disks, Network) |
| `GET` | `/api/jarvis/history` | Get rolling short-term conversation history turns |
| `DELETE`| `/api/jarvis/history` | Clear active conversation history |
| `POST` | `/api/jarvis/translate` | Multilingual text translation |
| `GET` | `/api/jarvis/meeting` | Get active meeting transcript buffer |
| `POST` | `/api/jarvis/meeting/start` | Start live meeting transcription mode |
| `POST` | `/api/jarvis/meeting/stop` | End meeting and generate structured summary |
| `GET` | `/api/jarvis/reminders` | List all scheduled reminders |
| `POST` | `/api/jarvis/reminders` | Create time-based reminder |
| `DELETE`| `/api/jarvis/reminders/<id>` | Delete scheduled reminder |
| `GET` | `/api/jarvis/reminders/due` | Check and pop due reminders |
| `POST` | `/api/jarvis/voice/auth` | Perform standalone voice verification |

---

### 🎬 3. Video Studio & Media Engine (`/api/jarvis/video/*`)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/project/create` | Initialize non-destructive project manifest |
| `GET` | `/project/<id>` | Load project timeline, tracks, and clips |
| `POST` | `/project/save` | Save multitrack project timeline |
| `GET` | `/projects` | List all saved editing projects |
| `POST` | `/project/duplicate` | Clone existing editing project |
| `DELETE`| `/project/<id>` | Delete project manifest from disk |
| `POST` | `/lossless/inspect` | Detailed ffprobe stream inspection (codecs, bitrate, GOP) |
| `POST` | `/lossless/keyframes` | Extract I-frame timestamps for clean GOP-aligned cuts |
| `POST` | `/lossless/compatibility` | Validate zero-reencode compatibility across multiple clips |
| `POST` | `/lossless/trim` | Execute zero-reencode stream-copy cut |
| `POST` | `/lossless/merge` | Concatenate compatible clips without re-encoding |
| `POST` | `/lossless/remux` | Recontainerize video (e.g. MKV $\to$ MP4) losslessly |
| `POST` | `/render/timeline` | Dispatch multitrack timeline render job to FFmpeg queue |
| `GET` | `/render/jobs` | Retrieve render export job queue and history |
| `GET` | `/render/status/<job_id>` | Stream live render progress (percent, fps, speed) |
| `POST` | `/render/cancel/<job_id>` | Terminate active background render process |
| `POST` | `/ai/scenes` | Detect visual shot boundaries and timestamps |
| `POST` | `/ai/silence` | Detect audio silence intervals for auto ripple cutting |
| `POST` | `/ai/plan` | Convert natural language prompt to structured edit plan |
| `POST` | `/subtitles/generate` | Speech-to-text audio transcription into SRT format |
| `POST` | `/subtitles/burn` | Hardcode subtitles into video stream |
| `POST` | `/audio/waveform` | Extract 100-point normalized waveform peak points |
| `POST` | `/audio/tts` | Synthesize text-to-speech audio clip |
| `POST` | `/audio/normalize` | Perform EBU R128 loudness normalization |
| `GET` | `/drives` | Discover mounted system drives with storage utilization |
| `POST` | `/drives/scan` | Recursively scan drive paths for video/audio assets |
| `GET` | `/drives/search` | Search indexed media files by keyword and type |
| `GET` | `/templates` | List Remotion motion graphics title templates |
| `POST` | `/templates/render` | Render parameterized title/lower-third card |
| `GET` | `/stream` | Stream local video file with HTTP 206 partial range support |
| `POST` | `/concat/dispatch` | Send JSON-RPC instruction to Concat adapter |

---

### 📰 4. News Intelligence (`/api/jarvis/news/*`)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/languages` | List supported news languages (en, hi, kn, ta, te, etc.) |
| `GET` | `/channels` | List all 24/7 Live TV news channels |
| `GET` | `/channels/<id>` | Resolve live YouTube video ID and embed metadata |
| `GET` | `/live` | Get live TV channel streams |
| `GET` | `/daily` | Fetch categorized RSS news articles (tech, world, etc.) |
| `GET` | `/briefing` | Generate short spoken summary of top news stories |
| `GET` | `/notifications` | Get breaking news notifications |
| `GET` | `/search` | Search current news feeds by query keyword |

---

## ⚙️ Environment Configuration

### Backend Environment (`backend/.env`)

```ini
# ── Server & Security ────────────────────────────────────────────────────────
FLASK_SECRET_KEY=generate-a-random-64-character-hex-string
JWT_SECRET_KEY=generate-another-random-64-character-hex-string
OWNER_NAME=Sir

# ── AI Neural Engine ─────────────────────────────────────────────────────────
GEMINI_API_KEY=your_google_gemini_api_key_here
YOUTUBE_API_KEY=your_google_youtube_data_api_v3_key_here

# ── Twilio Emergency Alerts (Intruder Protocol) ──────────────────────────────
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_twilio_auth_token_here
TWILIO_FROM=+14155238886
TWILIO_TO=+91XXXXXXXXXX

# ── SMTP Email Alerts (Intruder Protocol) ────────────────────────────────────
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_gmail_app_password_here
ALERT_EMAIL=owner_alert_destination@gmail.com

# ── Storage & Logging Paths ──────────────────────────────────────────────────
VOICE_SAMPLES_DIR=./data/voice_samples
INTRUDER_SNAPSHOTS_DIR=./data/intruder_snapshots
INCIDENT_LOG=./data/incidents.log

# ── Cloud Synchronization (Supabase / Lovable Cloud) ─────────────────────────
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_secret_key
SUPABASE_OWNER_ID=your_owner_uuid_from_setup
JARVIS_CLOUD_SYNC=true

# ── Concat RPC Port ──────────────────────────────────────────────────────────
CONCAT_RPC_PORT=9876
```

### Frontend Environment (`JARVIS_ASSIS/.env`)

```ini
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_publishable_key
VITE_SUPABASE_PROJECT_ID=your-project-id
```

---

## 🚀 Installation & Setup Guide

### System Prerequisites
* **Operating System:** Windows 10/11 (64-bit required for WMIC & Win32 system controls)
* **Python Runtime:** Python 3.10 to 3.14 (tested with Python 3.14.4)
* **Node.js Runtime:** Node.js v18.0.0+ (tested with v24.15)
* **Media Processor:** FFmpeg 7.0+ / 9.0+ with FFprobe installed and available on system `PATH`
  - *Windows Installation via Winget:*
    ```powershell
    winget install Gyan.FFmpeg
    ```

---

### Step 1: Clone & Prepare Workspace

```powershell
cd D:\NEXORA_AI\JARVIS_ASSIS
```

### Step 2: Backend Setup & Virtual Environment

1. Navigate to the backend directory:
   ```powershell
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```powershell
   python -m venv venv
   .\venv\Scripts\activate
   ```
3. Install Python dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
4. Copy `.env.example` to `.env` and populate your `GEMINI_API_KEY` and secrets:
   ```powershell
   copy .env.example .env
   ```
5. Start the Flask backend server:
   ```powershell
   python app.py
   ```
   *The backend will initialize and bind to `http://127.0.0.1:5000`.*

---

### Step 3: Frontend Setup & Dev Server

1. Open a new terminal in `D:\NEXORA_AI\JARVIS_ASSIS`:
   ```powershell
   npm install
   ```
2. Start the Vite development server:
   ```powershell
   npm run dev
   ```
3. Open your browser and navigate to:
   ```
   http://localhost:5173
   ```

---

### Step 4: First-Time Owner Enrollment Wizard
1. On initial boot, navigate to `http://localhost:5173/auth`.
2. Follow the setup wizard to:
   - Establish your secret numerical PIN.
   - Perform the 4-second microphone voice sample recording.
   - Scan the TOTP QR Code using Google Authenticator or your authenticator app of choice.
   - Download or record your Emergency Passphrase and Backup Codes.
3. Once authenticated, unlock your terminal to enter the **NEXORA AI Holographic HUD**.

---

### Step 5: Verification & Running Tests

Run the backend automated test suite to ensure all security modules, hardware salts, and video engines pass:
```powershell
cd D:\NEXORA_AI\JARVIS_ASSIS
python -m pytest backend/tests/ -v
```
**Expected Result:** `45 passed, 1 warning in ~4.3s`.

---

## 🤖 Guide for AI Coding Agents

When editing or extending NEXORA AI, observe the following conventions:

1. **Brand Identity:** The system name is **NEXORA AI** (not JARVIS). All user-visible strings, prompts, HUD panels, and logs must reflect this name.
2. **Backward-Compatible Routing:** Backend routes remain prefixed with `/api/jarvis/*` to maintain backward compatibility with all frontend services. Persona keys support both `"nexora"` and `"jarvis"`.
3. **Local-First & Fail-Soft:** All network, cloud, or external API calls must fail softly without crashing the local application. If `JARVIS_CLOUD_SYNC=false` or cloud keys are absent, NEXORA AI operates fully offline.
4. **Hardware Fingerprint Salt:** The hardware salt in `backend/security/hardware.py` must remain consistent; modifying its hashing algorithm will invalidate previously registered PINs.
5. **Non-Destructive Video Editing:** Never directly overwrite source media files in the Video Studio. Always perform non-destructive manifest editing and output rendered videos to the designated export cache (`jarvis_exports/` or user destination).
6. **Windows Win32 / PowerShell Integration:** System controls in `backend/system/` execute via PowerShell or Win32 APIs. Always wrap shell executions in error handlers to prevent UI stalls.

---

## 📜 License & Compliance

NEXORA AI is open-sourced under the **MIT License**.  
All third-party integrations (FFmpeg, OpenCut concepts, LosslessCut clean-room algorithms, Remotion-style templates) strictly comply with their respective open-source licensing terms.
