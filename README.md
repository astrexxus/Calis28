# Calis28 — 28-Day Calisthenics Workout Challenge

An offline-first Progressive Web App (PWA) for a **28-day zero-equipment calisthenics challenge**, built around guided 15-minute daily bodyweight circuits, animated movement demonstrations, and local progress tracking.

---

## Features

- **28-Day Progressive Plan (4 Weeks)**
  - **Week 1 · Foundation & Form** — Movement quality and baseline posture across all major patterns
  - **Week 2 · Volume & Posture** — Increased time under tension and work capacity
  - **Week 3 · Density & Control** — Shorter recovery intervals and controlled tempo reps
  - **Week 4 · Peak Conditioning** — Full-body endurance and clean execution
  - Sequential daily progression with an optional **Unlock All Days** toggle for free browsing.
- **16 Zero-Equipment Exercises Across 5 Muscle Groups**
  - **Chest & Arms:** Classic Push-Ups, Wide & Deep Push-Ups, Diamond Tricep Push-Ups
  - **Shoulders & Back:** Pike Push-Ups, Prone Superman Pulls, Prone Reverse Snow Angels
  - **Legs & Glutes:** Bodyweight Squats, Alternating Reverse Lunges, Floor Glute Bridges, Tempo Standing Calf Raises
  - **Core & Stability:** Dead Bug, Plank Shoulder Taps, Forearm Plank Hold
  - **Cardio & Conditioning:** High Knee March, Mountain Climbers, Step-Back Athletic Sprawls
- **Animated Exercise Demonstrations**
  - Smooth, looping SVG form animations for all 16 movements with muscle-target highlights, tap-to-pause playback, form cues, breathing cues, and beginner modifications.
- **Guided Interval Workout Player**
  - Full-screen timer with countdown ring, active work/rest phase tracking, round progress, `+15s` rest extension, previous/skip controls, Web Audio interval chimes, and optional spoken announcements (`SpeechSynthesis`).
- **Offline-First PWA & Progress Tracking**
  - Installable on iOS and Android via `vite-plugin-pwa` with precached assets and an offline status indicator.
  - All completed workouts, training minutes, goals, and weight check-in history persist locally in `localStorage`.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite
- **Styling:** Tailwind CSS v4 (`Playfair Display`, `Plus Jakarta Sans`, `JetBrains Mono`)
- **Icons & Audio:** `lucide-react`, Web Audio API (`audioCoach.ts`), Web Speech API
- **PWA:** `vite-plugin-pwa` + Workbox service worker caching
- **Persistence:** Browser `localStorage`

---

## Getting Started

### Prerequisites

- Node.js 20+ (or Bun)
- npm

### Local Development

```bash
# Install dependencies
npm install

# Start the development server on http://localhost:3000
npm run dev
```

### Type-Check & Production Build

```bash
# Run TypeScript check
npm run lint

# Build production bundle into ./dist
npm run build

# Preview the production build locally
npm run preview
```

---

## Installing on Your Phone (PWA)

PWAs require an **HTTPS** URL opened directly in your mobile browser (outside of embedded previews):

- **Android (Chrome):** Open the deployed HTTPS URL, tap the in-app **Install App** button (or Chrome menu → **Install app** / **Add to Home screen**).
- **iPhone / iPad (Safari):** Open the deployed HTTPS URL in Safari, tap the **Share** button, and select **Add to Home Screen**.

---

## Deploying

Calis28 is a static client-side web application—build with `npm run build` and deploy the `dist/` directory to any HTTPS static host (such as **Vercel**, **Netlify**, **Cloudflare Pages**, **Firebase Hosting**, or **GitHub Pages**).

---

## Project Structure

```text
├── index.html                   # App shell, metadata, PWA & Google Fonts links
├── vite.config.ts               # Vite + Tailwind + VitePWA manifest & service worker
├── public/                      # App icons & PWA maskable/touch assets
└── src/
    ├── App.tsx                  # Main workspace, 28-day grid, state persistence
    ├── index.css                # Theme tokens & surface/button utilities
    ├── components/
    │   ├── ExerciseIllustration.tsx # Animated SVG movement demonstrations
    │   ├── ExerciseLibrary.tsx      # Searchable & filterable 16-exercise catalog
    │   ├── WorkoutPlayer.tsx        # Guided interval workout timer & completion log
    │   ├── ProgressView.tsx         # KPIs, weight trend chart & coach settings
    │   ├── PWAInstallButton.tsx     # Cross-platform install prompt & iOS guide
    │   └── OfflineIndicator.tsx     # Offline status banner
    ├── data/
    │   └── calisthenicsPlan.ts  # 16 exercises & 28-day balanced workout circuits
    ├── hooks/
    │   ├── useOnlineStatus.ts   # Online/offline connectivity listener
    │   └── usePWAInstall.ts     # beforeinstallprompt & standalone detection
    ├── types/
    │   └── calisthenics.ts      # TypeScript interfaces & types
    └── utils/
        └── audioCoach.ts        # Web Audio chimes & speech announcements
```
