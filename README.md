# Student Attendance Tracker (Next.js + Tailwind CSS)

A multi-page **Next.js (App Router) + Tailwind CSS** Student Attendance Management System built from the Google Stitch design tokens (`#2563EB` Primary Blue, `#F8FAFC` Canvas, Space Grotesk + Instrument Sans + Space Mono typography, and 3D perspective stage/tilt cards).

## Routes & Architecture

- `/` ([src/app/page.jsx](src/app/page.jsx)) — **Landing Page**: Hero section with 3D perspective classroom preview + floating badge, 6 pointer-tracking 3D-tilt Feature cards, 3-step How It Works, About CTA, and Footer.
- `/dashboard` ([src/app/dashboard/page.jsx](src/app/dashboard/page.jsx)) — **Attendance Dashboard**:
  - Initial centered setup view (Session Name, Starting Roll No, Ending Roll No, Saved Sessions quick reuse)
  - 4 KPI cards, Roll Call & Bulk Actions (`All Present`, `All Absent`, `Reset Attendance`, voice-guided roll call, individual roll marking)
  - Selectable device speech voice, Hindi/Indian English auto preference, voice preview, and adjustable speaking speed
  - Focused Sequential **Roll Call Attendance View** (`P` / `A` / `←` / `→` / `Esc` shortcuts & Quick Roll Jump strip)
  - Horizontal card-grid Student Attendance Table with search & status filters
  - Live Attendance Reports with copy summary, Excel-friendly CSV export, and `localStorage` session saving
- `/analytics` ([src/app/analytics/page.jsx](src/app/analytics/page.jsx)) — **Attendance Report Analytics**:
  - Sections & Saved Sessions manager (create new dynamic sections, switch combined/per-session analytics, or click **Reuse** to open in `/dashboard`)
  - 3D-tilt KPI cards, 7-session 3D Bar Trend Chart, 3D Donut Status Breakdown, and Per-Student Roll-Number Analytics table

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Data and Voice

- Attendance sessions and voice preferences are stored in the current browser. This project does not yet include shared university storage or faculty accounts.
- Voice options come from the browser and operating system. Auto mode prefers an available Hindi or Indian English voice and falls back to another available voice.
