# 🦍 BeastMode AI — Smart Fitness & Gym Operating System

<p align="center">
  <a href="https://fit.mkhateeb.com" target="_blank">
    <img src="https://img.shields.io/badge/Live_App-fit.mkhateeb.com-00D2FF?style=for-the-badge&logo=vercel&logoColor=white" alt="BeastMode AI Live App" />
  </a>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 6" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL_%2B_RLS-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Security-OWASP_Hardened-10B981?style=for-the-badge&logo=security&logoColor=white" alt="Security" />
  <img src="https://img.shields.io/badge/PWA-Offline_Ready-FF6F00?style=for-the-badge&logo=pwa&logoColor=white" alt="PWA" />
</p>

<p align="center">
  <b>Train Smarter. Zero Distraction.</b><br />
  Bilingual (Arabic RTL / English LTR) AI workout planner, one-thumb live gym player, Olympic barbell plate calculator, and 4,100+ exercise library — 100% free, ad-free, and offline-ready.
</p>

---

## 🌐 Live Production App & Contact

- **Official Website:** [https://fit.mkhateeb.com](https://fit.mkhateeb.com)
- **Contact & Inquiries:** [m@mkhateeb.com](mailto:m@mkhateeb.com)
- **Source Code:** [github.com/Mak241288/New-Beast-Mode](https://github.com/Mak241288/New-Beast-Mode)

---

## 📸 Interface Showcase

<p align="center">
  <img src="docs/screenshots/dashboard_showcase.jpg" alt="BeastMode AI Dashboard Showcase" width="95%" />
</p>

<table align="center" width="100%">
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/workout_player_showcase.jpg" alt="Live Gym Workout Player" width="100%" />
      <br />
      <b>🏋️ Distraction-Free One-Thumb Live Gym Player</b>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/muscle_anatomy_showcase.jpg" alt="Muscle Anatomy & Exercise Wiki" width="100%" />
      <br />
      <b>🗺️ Interactive Muscle Map & 4,100+ Exercise Library</b>
    </td>
  </tr>
</table>

---

## 🌟 Core Highlights

### 1. ⚡ Zero-Scroll Workout-First Experience
- **Instant Hero Workout Card**: Open the app and launch today's workout in 1 tap — no clutter, no scrolling past walls of widgets.
- **Quick Day Switcher & Collapsible Details**: Switch days instantly, collapse/expand exercises, and access secondary tools cleanly via the `⋮` menu.
- **Streamlined Pre-Login Landing Page**: Minimal, fast welcome screen with instant guest mode or account login.

### 2. 🏋️ Distraction-Free Live Gym Player
- **One-Thumb Set Logging**: Quick `±2.5kg` and `±1 rep` steppers, smart auto-fill for upcoming sets, and default-hidden optional RPE (`+ RPE` toggle).
- **Built-In Olympic Barbell Plate Calculator**: Tap the weight to instantly visualize the exact plate stack per side (`25, 20, 15, 10, 5, 2.5, 1.25 kg`) for 20kg / 15kg / 10kg bars.
- **Screen Wake Lock + Offline Audio Chimes**: Keeps your screen awake during live sessions and plays Web Audio rest countdown chimes completely offline.
- **Real Session Metrics**: Accurate live calculation of lifted volume (`weight × reps`), completed sets, duration, and calories — zero fake placeholder numbers.

### 3. 🧠 AI Coaching & Modular Plan Architect
- **Gym & Home AI Plans (Groq LLaMA 3.3 & Gemini 2.5 Flash)**: Tailored weekly routines with injury awareness, 1-click AI/manual exercise swaps, and smart progressive overload suggestions.
- **Multi-Select Exercise Picker**: Browse 4,117+ bilingual exercises with fuzzy search (Fuse.js) and add multiple exercises to your plan in one batch.
- **Import & Export**: Paste or upload `.txt`/`.docx`/`.xlsx` routines, export to CSV/Print, or share directly on WhatsApp.

### 4. 🗺️ Anatomical Visuals & 4,100+ Exercise Library
- **Hevy-Style SVG Muscle Fallback**: When an exercise lacks external photos, a crisp anatomical vector highlights the exact target muscle — zero broken or random stock images.
- **Interactive Front/Back Body Map**: Tap any muscle group to filter exercises, inspect MuscleWiki technique guides, and open verified YouTube form tutorials.

### 5. 🛡️ Production Security & OWASP Hardening
- **Zero-Vulnerability Dependencies**: Hardened across frontend & backend (`npm audit: 0 vulnerabilities`).
- **Supabase Row-Level Security (RLS)**: Strict per-action policies across all 6 relational tables (`0` advisor warnings).
- **Auth & API Defense**: `HttpOnly` / `SameSite=Lax` JWT cookies, CSPRNG 6-digit OTPs with lockout, Helmet HSTS/CSP/Frameguard, NoSQL/prototype sanitization, strict request schema validation, and tiered rate limiters.
- **Graceful Shutdown & Observability**: `SIGTERM`/`SIGINT` cleanup, `/api/health` telemetry, structured logger, and idle lazy-loaded Sentry error tracking.

---

## 🏗️ Architecture & Modular Layout

```text
New BeastMode/
├── frontend/                  # React 19 + Vite 8 + TypeScript 6 + Vanilla CSS PWA
│   ├── src/
│   │   ├── components/
│   │   │   ├── plan/          # Modular Plan UI (ManualPlanBuilderModal, ExercisePickerModal,
│   │   │   │                  #   EditPlanExerciseModal, ImportPlanModal, PlanToolsHeader, ...)
│   │   │   └── ...            # GlobalWorkoutPlayer, PlateCalculatorPopover, InteractiveBodyMap, ...
│   │   ├── pages/             # LandingPage, Dashboard, MyPlan, ExerciseLibrary, Stats, Profile, AboutUs, ...
│   │   ├── utils/             # workoutMetrics, plateCalculator, planRoutines, urlSanitizer, toast, ...
│   │   └── __tests__/         # Vitest 4 unit test suites (30+ tests)
│   └── e2e/smoke.mjs          # Production bundle HTTP + SEO + OG asset E2E smoke test
│
├── backend/                   # Node.js + Express + TypeScript + Prisma ORM
│   ├── prisma/                # Schema & database definitions
│   └── src/
│       ├── controllers/       # Auth, Workout, Stats, Sync controllers
│       ├── middleware/        # JWT Cookie Auth, Rate Limiters, Schema Validation
│       ├── routes/            # Express API routes
│       └── services/          # Groq & Gemini AI engines + Exercise Catalog
│
└── .github/workflows/ci.yml   # Automated CI: Oxlint, Vitest, Backend Security Tests, Builds & E2E
```

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript 6, Vite 8 (Rolldown), Vanilla CSS Glassmorphism, Lucide React, Fuse.js |
| **Backend** | Node.js, Express, TypeScript, Prisma ORM, Helmet, Express Rate Limit |
| **Database & Sync** | Supabase PostgreSQL (RLS) + Offline-First LocalStorage / IndexedDB / Service Worker |
| **AI Engines** | Groq LLaMA 3.3 70B & Google Gemini 2.5 Flash |
| **Quality & CI** | Oxlint (`0` warnings), Vitest 4, Backend Security Test Suite, E2E Smoke Runner, GitHub Actions |

---

## 🚀 Local Development Quickstart

### 1. Clone & Configure
```bash
git clone https://github.com/Mak241288/New-Beast-Mode.git
cd New-Beast-Mode
```

Create `backend/.env` (see `backend/.env.example`) and `frontend/.env`:
```env
# backend/.env
PORT=5000
JWT_SECRET=your_super_secret_jwt_key
DATABASE_URL="file:./prisma/dev.db"
GROQ_API_KEY=your_groq_api_key
GEMINI_API_KEY=your_gemini_api_key
CLIENT_URL=http://localhost:5173
```

```env
# frontend/.env
VITE_API_URL=http://localhost:5000/api
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 2. Install & Run
```bash
# Terminal 1 — Backend
cd backend
npm install
npx prisma db push
npm run dev

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev
```

---

## 🧪 Testing & Verification

```bash
# Frontend: Lint + Unit Tests + Production Build + E2E Smoke
cd frontend
npm run lint
npm test
npm run build
npm run test:e2e

# Backend: Security & Integrity Tests + TypeScript Build
cd backend
npm test
npm run build
```

---

## 📬 Contact & Inquiries

Questions, feedback, bug reports, or collaboration inquiries?

- **Email:** [m@mkhateeb.com](mailto:m@mkhateeb.com)
- **Website:** [https://fit.mkhateeb.com](https://fit.mkhateeb.com)

---

## 📜 License

Licensed under the MIT License. Built with precision for athletes everywhere. **Activate BEASTMODE. 🦍⚡**
