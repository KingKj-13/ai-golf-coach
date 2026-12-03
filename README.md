# AI Golf Performance Platform — Mac Server + iPhone Wireless Camera

A comprehensive, premium-level **AI Golf Performance and Coaching Platform** benchmarked against **GolfFix Advanced/Premium** and professional sports biomechanics standards:
- **Mac / PC**: Main processing server running computer vision pipelines (OpenCV, MediaPipe Tasks Pose Landmarker), 45+ swing fault diagnostic rules, conversational AI Head Coach with long-term memory, Shot Fix causal engine, millisecond Rhythm & Tempo analysis, Square Golf / GSPro launch monitor integration, 2D driving range dispersion visualizer, and SQLite storage.
- **iPhone**: Wireless camera input streaming 1080p @ 60 FPS via WebRTC over local Wi-Fi with hands-free address auto-record optical triggers and audio cues.
- **100% Local & Free**: Operates without cloud processing, paid APIs, hosting subscriptions, or Apple Developer fees.

---

## Architecture

```mermaid
flowchart LR
    subgraph iPhone ["iPhone (Wireless Camera Client)"]
        direction TB
        Safari["Safari Browser (https://mac-ip:5173/camera)"]
        CamFeed["Rear Wide Camera (1080p @ 60 FPS)"]
        HUD["Minimal HUD + Live Recording Badge"]
        WebRTCSender["WebRTC MediaStream Sender"]
        CamFeed --> WebRTCSender
        HUD -.-> CamFeed
    end

    subgraph LocalWiFi ["Local Wi-Fi Network"]
        direction TB
        WSSignaling["Local WebRTC Signaling (/ws/signaling)"]
        VideoRTP["Hardware-Accelerated WebRTC Stream"]
    end

    subgraph MacServer ["Mac (Main Performance Platform)"]
        direction TB
        Dashboard["React + TypeScript 11-Section Platform (Port 5173)"]
        QR["Auto-Generated QR Code & IP Discovery"]
        AutoTrigger["Hands-Free Optical Motion Trigger + Web Audio"]
        FastAPI["FastAPI Processing Server (Port 8000)"]
        CV["MediaPipe 33-pt Pose Landmarker + 1-Euro Filter"]
        IssueEngine["45+ Clinical Swing Fault Rules (8 Phases)"]
        ShotFix["10 Core Shot Pathologies Causal Diagnostician"]
        Coach["Conversational AI Head Coach with Memory"]
        Tempo["Millisecond Rhythm & Tempo (3:1 Tour Benchmark)"]
        RangeMap["Interactive 2D Driving Range & Shot Dispersion"]
        ProLib["7 Tour Reference Archetypes & Stickman Studio"]
        LaunchMonitor["Square Golf / GSPro Tri-Modal Correlation"]
        Reports["Daily & Monthly Reports with PDF Export"]
        DB[(Local SQLite Storage)]

        Dashboard --> AutoTrigger
        QR --> Safari
        FastAPI --> CV --> IssueEngine --> ShotFix --> Coach --> Tempo --> RangeMap --> LaunchMonitor --> DB
    end

    WebRTCSender -->|Low-Latency 60fps Video| VideoRTP --> Dashboard
    WSSignaling <--> Safari
    WSSignaling <--> Dashboard
```

---

## 11 Core Platform Modules

### 1. Hands-Free Recording & Wireless Camera Hub (`/record`)
- **Hands-Free Optical Auto-Trigger**: Monitors address posture stillness. When still for 1.2s, arms with an audio cue; takeaway motion automatically triggers recording; finish hold automatically stops and initiates Mac analysis.
- **Web Audio API Feedback**: Low-latency synthesized sound cues for armed alert, swing trigger, and completion.
- **iPhone Safari Client**: Scans QR code to stream 1080p @ 60 FPS without installing an app or draining phone battery on AI models.
- **Mac Local Cameras & File Import**: Also supports Mac FaceTime cameras and drag-and-drop MP4/MOV/WebM video uploads.

### 2. Multi-Modal Swing Analysis (`/analysis`)
- **Interactive Video Player**: Frame-by-frame scrubbing, 0.1x-1.0x slow-mo, and toggleable 33-joint skeleton, club shaft, clubhead, and swing plane corridor.
- **45+ Swing Fault Diagnostics**: Evaluates Posture, Takeaway, Backswing, Transition, Downswing, Impact, Follow-Through, and Finish against tour benchmarks with severity tags (Minor, Moderate, Critical).
- **Rhythm & Tempo Analyzer**: Millisecond duration timers for Backswing, Top Pause, Downswing, and Backswing:Downswing ratio (3:1 Tour Standard).
- **Functional Swing Plane Corridor**: Calculates delivery corridor (Shaft plane to Shoulder plane) classifying On-Plane, Over-The-Top, or Under-Plane.
- **Kinematic Sequence Efficiency**: 4-segment velocity transfer (Pelvis &rarr; Thorax &rarr; Hands &rarr; Clubhead).

### 3. Interactive 2D Driving Range & Shot Dispersion Map (`/analysis` &rarr; Range Tab)
- **Top-Down Turf Visualizer**: Concentric yardage arcs (50y to 350y), fairway target corridor, and animated ball flight curve with rollout.
- **Tri-Modal Telemetry**: Carry distance, rollout, lateral offline deviation, ball speed, launch angle, and spin rate.
- **Shot Dispersion Oval**: Evaluates shot scatter radius and fairway landing percentage across recorded swings.
- **Interactive Shot Simulator**: Simulate straight, draw, and fade ball flights on the range.

### 4. Personalised AI Head Coach (`/coach`)
- **Historical Session Memory**: Queries long-term SQLite database across practice sessions, detecting recurring faults, scoring trends, and drill adherence.
- **4-Tier Biomechanical Taxonomy**: Strictly separates *Observations*, *Estimates*, *Hypotheses*, and *Recommendations* to prevent speculative hallucination.
- **Dynamic Practice Plans**: Tailors structured 4-week development programs based on your primary swing flaws.

### 5. Shot Fix Lessons (`/shot-fix`)
- **10 Core Pathologies**: Dedicated causal breakdowns for Slice, Hook, Pull, Push, Distance Loss, Skying, Fat, Topped, Shank, and Toe Strike.
- **Causal Evidence Ranking**: Ranks root biomechanical causes with percentage confidence and supporting measured angles.
- **Instant Drill Links**: Direct one-click navigation to targeted corrective drills.

### 6. Fundamentals Academy (`/academy`)
- Comprehensive curriculum covering **Grip**, **Stance & Width**, **Body Alignment**, **Spine Posture & Tilt**, **Ball Positioning**, and **Dynamic Weight Transfer** with key checkpoints and common traps.

### 7. Focus Drills Catalog (`/drills`)
- 20+ clinical drills across Posture, Swing Plane, Tempo, Rotation, and Power.
- Interactive **"Log Reps"** modal saving completed drill sets directly into the SQLite database.

### 8. Professional Reference Library (`/pro-library`)
- 7 Tour archetypes: *Modern Power Draw*, *Precision Compression*, *High Fade Specialist*, *Single Plane Moe Norman*, *Classic Smooth Tempo*, *Tour Stinger*, and *Tour Wedge*.
- Phase-by-phase target angles, attack angles, smash factors, and launch telemetry.

### 9. Dual Swing Comparison & Tour Pro Studio (`/compare`)
- **Player vs Player**: Side-by-side synchronized video playback with key position locks (Address, Top, Impact, Finish).
- **Tour Pro Posture Studio**: Compare your swing directly against Tour Pro archetypes with an interactive SVG stickman reference and real-time degree delta variance matrix.

### 10. Performance Reports & PDF Export (`/reports`)
- **Daily Performance Reports**: Total swings, average score, practice duration, primary fault, and swing breakdown with club filtering.
- **Monthly Performance Reports**: Scoring progression, practice streaks, tempo distribution, and clean, printable PDF export.

### 11. Launch Monitor & Simulator Integration
- Open API ingestion compatible with Square Golf, GSPro, and FlightScope telemetry over local Wi-Fi UDP.

---

## Quick Start Guide

### 1. Prerequisites
- **Mac / PC**: Python 3.10+ and Node.js 18+ installed.
- **iPhone**: Connected to the **same local Wi-Fi network** as the Mac.

### 2. Install

From the project folder:

```bash
python -m venv .venv
# macOS / Linux
.venv/bin/pip install -r backend/requirements.txt
# Windows
.venv\Scripts\pip install -r backend\requirements.txt

npm --prefix frontend install
```

The backend downloads the MediaPipe Pose Landmarker model (`pose_landmarker_full.task`, Apache 2.0) into `backend/data/models/` the first time it starts. To load a demo swing (a synthetic stick-figure video, no real footage), run `python -m backend.app.tools.seed_demo`.

### 3. Launch the Application

#### On macOS / Linux:
```bash
chmod +x start_mac.sh
./start_mac.sh
```

#### On Windows:
Double-click `start_app.bat` or run:
```powershell
.\start_app.bat
```

#### Or start manually in two terminal tabs:
**Terminal 1 (FastAPI Backend):**
```bash
.venv/bin/python -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```
(On Windows use `.venv\Scripts\python.exe`.)

**Terminal 2 (Vite Frontend):**
```bash
npm --prefix frontend run dev -- --host
```

---

## Connecting the iPhone (3 Steps)

1. Open your browser on the Mac to **`https://localhost:5173`**.
2. Click **"Record Swing"** &rarr; **"Connect iPhone QR"**.
3. On the iPhone:
   - Open the **Camera app** and scan the QR code (or type the displayed URL into Safari).
   - Safari will display: *"This Connection Is Not Private"* (due to the local self-signed HTTPS certificate).
   - Tap **Show Details** &rarr; tap **visit this website** &rarr; tap **Visit Website**.
   - Tap **Allow** when Safari requests camera access.

The iPhone camera feed will appear live on your Mac dashboard with real-time 1080p @ 60 FPS WebRTC streaming!

---

## Testing & Quality Verification

Run the full pytest suite from the project folder:
```bash
.venv/bin/python -m pytest
```
**Result**: 30 of 30 tests passing. On a fresh clone the tests seed the synthetic demo swing first, because several of them need one analysed session.

Run the frontend production build:
```bash
npm --prefix frontend run build
```
**Result**: TypeScript + Vite 0 errors, build completed in ~2s.
