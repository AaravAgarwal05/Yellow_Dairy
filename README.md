# Yellow Diary

**Find Trusted Local Services Near You.**

Yellow Diary is a full-stack digital Yellow Pages-style local service provider directory built for India. It connects citizens with local electricians, plumbers, carpenters, AC repair technicians, appliance repair specialists, painters, cleaners, mechanics, RO technicians, and pest control services.

---

## Engineering Documentation

Comprehensive A-to-Z technical documentation is available in [`docs/`](./docs/README.md):

- **[Documentation Index](./docs/README.md)** — Quick navigation guide
- **[System Architecture](./docs/ARCHITECTURE.md)** — High-level component & sequence diagrams, frontend/backend layering
- **[Database Schema & ERD](./docs/DATABASE_SCHEMA.md)** — SQLAlchemy 2.0 schema, indexes, and structured `provider_code` specification
- **[REST API Reference](./docs/API_REFERENCE.md)** — Complete `/api/v1` endpoint reference, parameters, and RBAC rules
- **[Security & RBAC](./docs/SECURITY_AND_RBAC.md)** — JWT access/refresh lifecycle, role matrix, guest phone masking, and signed KYC URLs
- **[Geospatial & Maps](./docs/GEOSPATIAL_AND_MAPS.md)** — 3-tier map hierarchy, Haversine distance & ETA, bounding-box search, and GPS onboarding
- **[Testing & Operations](./docs/TESTING_AND_OPERATIONS.md)** — Local setup, seeding, Pytest, Vite build, and Playwright E2E browser tests

---

## Features

- **Public Service Discovery**: Search providers by name, service category, city, or locality; filter by rating, verification status, availability, and visiting charge; sort by highest rated, lowest charge, verified first, or nearest distance.
- **Interactive Map (Leaflet + OpenStreetMap)**: Toggle between list and map views, distinguish verified vs. unverified providers, inspect popups, use browser geolocation, or fall back to manual MP city selection.
- **Provider Profiles & Direct Contact**: View experience, visiting charges in INR, working hours, map location, and contact providers directly via phone (`tel:`) or WhatsApp (`wa.me`).
- **Ratings & Reviews**: Authenticated citizens can submit 1–5 star reviews (max 500 chars), edit their own reviews, and see real-time average and Bayesian weighted rating recalculations.
- **Provider Dashboard**: Service providers can register, create/edit their business profile, pick coordinates on an interactive map, update availability (`Available`, `Busy`, `On Leave`), and submit verification requests.
- **Admin Dashboard & Verification**: Admins can view live platform statistics and Recharts analytics, approve or reject provider verification requests, manage provider active/verification statuses, and moderate reviews.

---

## Technology Stack

### Frontend
- React 18, TypeScript, Vite
- Tailwind CSS, Lucide React, Sonner (toasts)
- React Router DOM, TanStack Query, Axios
- React Hook Form + Zod
- Leaflet & React Leaflet (OpenStreetMap)
- Recharts

### Backend
- Python 3.11+, FastAPI, Uvicorn
- SQLAlchemy 2.0, SQLite (`backend/yellow_diary.db`)
- Pydantic v2, Pydantic Settings
- PyJWT + bcrypt authentication
- Pytest + HTTPX

---

## Architecture Overview

Yellow Diary uses a **modular monolithic architecture** with separate `frontend/` and `backend/` applications communicating over a versioned REST API (`/api/v1`).

- `backend/app/api/routes/` — Modular FastAPI route handlers (`auth`, `categories`, `providers`, `reviews`, `provider_dashboard`, `verification`, `admin`).
- `backend/app/models/` — SQLAlchemy 2.0 ORM models (`User`, `ServiceCategory`, `ServiceProvider`, `Review`, `VerificationRequest`, `AuditLog`).
- `backend/app/services/` — Shared business logic (Haversine distance search, Bayesian weighted rating calculation).
- `frontend/src/` — React SPA with role-based protected routing (`CITIZEN`, `PROVIDER`, `ADMIN`), centralized Axios client, and TanStack Query caching.

---

## Folder Structure

```text
.
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── deps.py
│   │   │   └── routes/
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── utils/
│   ├── tests/
│   ├── .env.example
│   ├── main.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── types/
│   │   └── utils/
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── .gitignore
└── README.md
```

---

## Prerequisites

- Python 3.11 or higher
- Node.js 18+ and npm

---

## Option 1: Local Development (Python + Node — 2 Steps)

### Step 1 — Start the Backend (FastAPI + SQLite)

```bash
cd backend

# Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate
# Windows PowerShell: venv\Scripts\Activate.ps1

# Install dependencies & configure environment
pip install -r requirements.txt
cp .env.example .env

# Initialize and seed SQLite database (36 states, 94 cities, 2,820+ providers)
python -m app.db.seed

# Start FastAPI server
uvicorn main:app --reload --port 8000
```

- Backend API: `http://localhost:8000`
- Swagger API Docs: `http://localhost:8000/docs`

### Step 2 — Start the Frontend (React + Vite)

```bash
cd frontend

# Install dependencies & configure environment
npm install
cp .env.example .env

# Start Vite dev server
npm run dev
```

- Frontend App: `http://localhost:5173`

---

## Option 2: Full-Stack Docker (PostgreSQL + Redis + Cloudflare)

A single `docker-compose.yml` launches the **YellowDiary** project with 5 containers (`postgres`, `redis`, `backend`, `frontend`, and `cloudflared`):

```bash
# Build and start the entire stack
docker compose up --build -d

# View your live public Cloudflare URL
docker compose logs cloudflared | grep trycloudflare.com
```

- **Public URL**: Printed by `cloudflared` (`https://<random>.trycloudflare.com`)
- **Local Frontend**: `http://localhost:5173` (Nginx proxies `/api/` to `backend:8000`)
- **Local Backend & Docs**: `http://localhost:8000/docs`
- **PostgreSQL Migration**: On first start, `backend` automatically runs `python -m app.db.migrate_sqlite_to_postgres` to migrate all data from `backend/yellow_diary.db` into PostgreSQL (or seeds PostgreSQL directly if no SQLite file is present).
- **Redis Caching**: Caches categories, states, cities, districts, and featured providers with automatic cache invalidation on writes.

To stop all Docker containers:
```bash
docker compose down
```

---

## Share Publicly via Cloudflare Tunnel (Local Dev)

After both the backend (`:8000`) and frontend (`:5173`) are running locally, you can expose them to the internet with free **Cloudflare Quick Tunnels** (no Cloudflare account required):

1. **Install `cloudflared`** (one-time, Linux x86_64):
   ```bash
   mkdir -p ~/.local/bin
   curl -fsSL -o ~/.local/bin/cloudflared https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64
   chmod +x ~/.local/bin/cloudflared
   ```

2. **Ensure Vite API Proxy is used** in `frontend/.env` (already configured in `vite.config.ts` with `allowedHosts: true`):
   ```env
   VITE_API_BASE_URL=/api/v1
   ```

3. **Start Cloudflare Tunnels** in separate terminals:
   ```bash
   # Public Frontend URL (automatically proxies /api/v1 to :8000)
   ~/.local/bin/cloudflared tunnel --url http://127.0.0.1:5173

   # Optional: Public Backend / Swagger Docs URL
   ~/.local/bin/cloudflared tunnel --url http://127.0.0.1:8000
   ```

Cloudflare will print `https://<random-subdomain>.trycloudflare.com` URLs that anyone on the internet can open.

---

## Demo Credentials (Development Only)

All seeded providers and accounts are demonstration data for Madhya Pradesh (Bhopal, Indore, Jabalpur, Gwalior, Ujjain, Sagar). Do not use these credentials in production.

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@yellowdiary.local` | `Admin@12345` |
| **Citizen** | `citizen@yellowdiary.local` | `Citizen@12345` |
| **Provider** | `provider@yellowdiary.local` | `Provider@12345` |

---

## Environment Variables

### Backend (`backend/.env`)
```env
APP_NAME=Yellow Diary
DATABASE_URL=sqlite:///./yellow_diary.db
SECRET_KEY=replace_with_a_secure_random_secret
ACCESS_TOKEN_EXPIRE_MINUTES=60
CORS_ORIGINS=http://localhost:5173
```

### Frontend (`frontend/.env`)
```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

---

## Running Tests

### Backend Tests (Pytest + HTTPX)
```bash
cd backend
./venv/bin/pytest -v
```

### Frontend Build & Type Check
```bash
cd frontend
npm run build
```

---

## Troubleshooting

- **CORS errors**: Ensure `CORS_ORIGINS` in `backend/.env` matches your frontend URL (`http://localhost:5173`).
- **Database reset**: Delete `backend/yellow_diary.db` and re-run `python -m app.db.seed`.
- **Map tiles not loading**: OpenStreetMap tiles require an active internet connection in the browser.

---

## Current MVP Limitations & Future Enhancements

- **MVP Limitations**: Local SQLite database; demonstration-only verification workflow (no real Aadhaar/DigiLocker KYC); no online payment or appointment booking; no SMS/email notifications.
- **Platform Enhancements**: PostgreSQL + PostGIS spatial queries, automated DigiLocker e-KYC, OTP phone verification, appointment scheduling, bilingual Hindi + English UI, and push/WhatsApp notifications.

### Next-Phase AI Features (Planned)
1. **Natural-Language Problem Search ("Smart Triage")**: Allow citizens to type plain-English queries (e.g., *"My split AC is leaking water in Vijay Nagar, Indore under ₹300"*) and automatically extract the service category, state/city/locality, and budget filter.
2. **AI Review Insights & Summary Card**: Summarize customer reviews on each provider profile into a concise **"What Citizens Say"** card highlighting key strengths, recurring feedback, and sentiment breakdown.
3. **AI-Assisted Provider Bio & Review Reply Generator**: Help technicians generate polished business descriptions from brief keywords during onboarding and draft polite one-click replies to customer reviews.
4. **Automated Review Moderation & Spam Detection**: Automatically score and flag incoming reviews containing spam links, abusive language, or suspicious patterns before entering the admin moderation queue.
5. **Pre-Visit Issue Triage & Safety Tips**: Provide quick safety guidance (e.g., electrical/gas shutoff precautions) based on a citizen's issue description and recommend the appropriate technician category.
