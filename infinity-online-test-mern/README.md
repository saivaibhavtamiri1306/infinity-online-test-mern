<div align="center">
  <img src="./assets/banner.svg" alt="Infinity Classes Online Assessment Studio Banner" width="100%" />

  <br/><br/>

  <p align="center">
    <img src="https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Express.js-4.x-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express" />
    <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=0b1120" alt="React" />
    <img src="https://img.shields.io/badge/Node.js-LTS-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/Security-Zero--Leak_Engine-818CF8?style=for-the-badge&logo=shield&logoColor=white" alt="Zero-Leak Engine" />
  </p>

  <p align="center">
    <strong>A server-authoritative, mobile-first online MCQ assessment platform engineered for exam integrity, sub-second UX, and zero answer leakage.</strong>
  </p>

  <p align="center">
    <a href="#-live-deployment--demo-credentials"><strong>Live Demo &amp; Logins</strong></a> ·
    <a href="#-security--exam-integrity-guarantees"><strong>Integrity Proof</strong></a> ·
    <a href="#-system-architecture"><strong>Architecture</strong></a> ·
    <a href="#-local-setup"><strong>Local Setup</strong></a> ·
    <a href="#-cloud-deployment-guide"><strong>Deployment</strong></a>
  </p>
</div>

---

## 🌐 Live Deployment & Demo Credentials

> **Note on Render Free Tier:** If the backend has been idle for 15+ minutes, the very first request may take ~30 seconds to cold-start. A live status pill on the landing screen automatically indicates when the API & MongoDB are online.

| Service | Live URL |
| :--- | :--- |
| **Frontend Web App (Vercel / Netlify)** | `https://<your-frontend-url>.vercel.app` |
| **Backend REST API Health (Render)** | `https://<your-backend-url>.onrender.com/api/health` |

### Demo Login Credentials (One-Click Auto-Fill Available on Login Page)

| Role | Email | Password | Access |
| :--- | :--- | :--- | :--- |
| **Demo Student** | `student@infinityclasses.demo` | `Student@123` | Take 10-MCQ timed tests, auto-save & resume, view answer forensics & score history |
| **Demo Admin** | `admin@infinityclasses.demo` | `Admin@123` | Full question bank CRUD with live split-screen student-view preview |

---

## ✨ Feature Highlights

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🎬 Cinematic Studio Interface</h3>
      <ul>
        <li><strong>Orbital Infinity Intro:</strong> 1.5s vector reveal (once per session, skippable) that never interrupts an active exam.</li>
        <li><strong>Interactive Cursor Aurora &amp; 3D Telemetry Card:</strong> Live-tilting exam preview card with mouse-tracked lighting.</li>
        <li><strong>Zero-Asset Web Audio Cues:</strong> Subtle tactile feedback tones with a navbar mute toggle.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>⚡ Precision Test Arena</h3>
      <ul>
        <li><strong>10 Randomized MCQs, 1 Per Screen:</strong> Smooth Next/Previous navigation and answered/unanswered/flagged navigator palette.</li>
        <li><strong>Keyboard Power Controls:</strong> Press <code>A–D</code> or <code>1–4</code> to select, <code>← / →</code> to navigate, and <code>F</code> to flag for review.</li>
        <li><strong>Mobile-First Layout:</strong> Sticky countdown header, large touch targets, and collapsible mobile question drawer.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📊 Answer Forensics &amp; History</h3>
      <ul>
        <li><strong>Animated Radial Score Gauge:</strong> Instant accuracy ring, time taken, and average seconds per question.</li>
        <li><strong>Forensics Filter Bar:</strong> Filter post-submit breakdown by <em>All</em>, <em>Correct</em>, <em>Wrong</em>, or <em>Skipped</em>.</li>
        <li><strong>SVG Performance Sparkline:</strong> Visual accuracy trajectory across past attempts on the student dashboard.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🛠️ Admin Question Studio</h3>
      <ul>
        <li><strong>Live Split-Screen Preview:</strong> Watch the exact student-facing MCQ card update as you create or edit questions.</li>
        <li><strong>Instant Search &amp; Role Guard:</strong> Protected by JWT verification + server-side <code>requireAdmin</code> middleware.</li>
        <li><strong>Historical Snapshot Safety:</strong> Editing or deleting a question never corrupts previously submitted student results.</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🛡️ Security & Exam Integrity Guarantees

| Evaluation Criterion | Engineering Implementation |
| :--- | :--- |
| **Zero Answer Leakage (Even in DevTools)** | Active attempt payloads pass through `serializeActiveAttempt()`, which explicitly strips `correctOption`. Grading runs 100% server-side and correct answers are only returned once `status === 'submitted'`. Verified live inside the in-app **Zero-Leak Telemetry Drawer**. |
| **Refresh & Browser-Reopen Proof Timer** | Each test stores `startedAt` and `expiresAt` (`startedAt + 10 min`) in MongoDB. Every tap persists to MongoDB via `PATCH /api/attempts/:id/answer`. On refresh or reopen, `GET /api/attempts/active` re-syncs exact `remainingMs` from the server clock and auto-submits expired sessions. |
| **No Double Submissions** | `POST /api/attempts/:id/submit` uses an atomic `Attempt.findOneAndUpdate({ _id, userId, status: 'in_progress' }, { $set: { status: 'submitted', ... } })` lock. Any concurrent or repeat submit receives `409 Conflict`. |
| **Production API Hardening** | bcrypt salted password hashing (10 rounds), signed JWT tokens, HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), auth rate limiting, `X-Response-Time` latency telemetry, and graceful shutdown. |

---

## 🏗️ System Architecture

<div align="center">
  <img src="./assets/architecture.svg" alt="Infinity Classes System Architecture" width="100%" />
</div>

---

## 🔌 REST API Surface

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Live server uptime & MongoDB connection state |
| `POST` | `/api/auth/signup` | Public | Register a new student account (bcrypt hashed) |
| `POST` | `/api/auth/login` | Public | Authenticate student or admin and issue JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Hydrate current user profile |
| `GET` | `/api/attempts/active` | Student | Resume in-progress attempt or auto-submit if expired |
| `POST` | `/api/attempts/start` | Student | Start a 10-MCQ attempt (or resume active one) |
| `PATCH` | `/api/attempts/:id/answer` | Student | Persist answer choice & return fresh server `remainingMs` |
| `POST` | `/api/attempts/:id/submit` | Student | Atomically lock, grade server-side, and return breakdown |
| `GET` | `/api/attempts/history` | Student | Fetch past submitted attempts (score, date, time taken) |
| `GET` | `/api/attempts/:id/result` | Student | Retrieve full answer forensics (blocked before submit) |
| `GET / POST / PUT / DELETE` | `/api/admin/questions` | Admin | Full CRUD management of the MCQ question bank |

---

## 💻 Local Setup

### Prerequisites
- Node.js v18+ and npm
- A free [MongoDB Atlas](https://www.mongodb.com/atlas) connection string

### 1. Clone the Repository
```bash
git clone https://github.com/saivaibhavtamiri1306/infinity-online-test-mern.git
cd infinity-online-test-mern
```

### 2. Configure & Run Backend
```bash
cd server
cp .env.example .env
# Edit server/.env and add your MONGO_URI and JWT_SECRET
npm install
npm run seed   # Optional: server also auto-seeds demo users & 15 MCQs on first boot
npm run dev
```

### 3. Configure & Run Frontend
```bash
cd ../client
cp .env.example .env
# Verify VITE_API_URL=http://localhost:5000/api
npm install
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## 🚀 Cloud Deployment Guide

1. **MongoDB Atlas:** Allow IP `0.0.0.0/0` in *Network Access* and copy your Drivers connection string (`mongodb+srv://...`).
2. **Render (Backend):** Create a Web Service with Root Directory `server`, Build Command `npm install`, Start Command `npm start`, and set `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL`. Demo accounts & 15 MCQs seed automatically on first boot.
3. **Vercel (Frontend):** Import the same GitHub repo with Root Directory `client`, Framework `Vite`, and set `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
4. **Update CORS:** Paste your deployed Vercel URL into Render's `CLIENT_URL` environment variable and save.

---

## 📁 Project Structure

```text
infinity-online-test-mern/
├── assets/                     # Custom animated SVGs for GitHub README
├── server/
│   ├── src/
│   │   ├── config/db.js        # MongoDB connection handler
│   │   ├── middleware/         # JWT auth, Admin guard, Security hardening & rate limiter
│   │   ├── models/             # User, Question, and snapshot-safe Attempt schemas
│   │   ├── routes/             # auth.js, admin.js, attempts.js
│   │   ├── utils/seedData.js   # Idempotent auto-seeder (demo logins + 15 MCQs)
│   │   ├── seed.js             # Standalone CLI seed script
│   │   └── server.js           # Hardened Express entry point
│   └── .env.example
└── client/
    ├── public/_redirects       # Netlify SPA refresh rule
    ├── vercel.json             # Vercel SPA refresh rule
    ├── src/
    │   ├── api/client.js       # Fetch client with JWT injection
    │   ├── context/            # AuthContext provider
    │   ├── utils/soundEngine.js# Zero-asset Web Audio tactile sound engine
    │   ├── components/         # InfinityLogo, CinematicIntro, Navbar, RadialScoreRing, ScoreSparkline, IntegrityInspector
    │   └── pages/              # LandingAuthPage, DashboardPage, TestPage, ResultPage, AdminPage
    └── .env.example
```

<div align="center">
  <br/>
  <img src="./assets/footer.svg" alt="Infinity Classes Footer" width="100%" />
</div>
