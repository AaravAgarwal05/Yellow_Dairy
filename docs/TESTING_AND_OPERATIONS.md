# Testing & Operations Guide

## 1. Local Environment Setup

### Backend (`backend/.env`)
```env
APP_NAME=Yellow Diary
DATABASE_URL=sqlite:///./yellow_diary.db
SECRET_KEY=replace_with_a_secure_random_secret
ACCESS_TOKEN_EXPIRE_MINUTES=120
CORS_ORIGINS=http://localhost:5173
```

### Frontend (`frontend/.env`)
```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

---

## 2. Database Initialization & Seeding

```bash
cd backend
source venv/bin/activate
python -m app.db.seed
```

This idempotently populates `backend/yellow_diary.db` with:
- `10` service categories
- `36` Indian States/UTs & `94` major cities
- `55` Madhya Pradesh districts
- `940` demo service providers with structured `provider_code`s and intra-city locality coordinates
- `2,352` demo reviews (1–5 stars, tags, replies, flagged samples)

### Demo Credentials (Development Only)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@yellowdiary.local` | `Admin@12345` |
| **Super Admin** | `superadmin@yellowdiary.local` | `SuperAdmin@12345` |
| **Citizen** | `citizen@yellowdiary.local` | `Citizen@12345` |
| **Provider** | `provider@yellowdiary.local` | `Provider@12345` |

---

## 3. Running the Application

```bash
# Terminal 1 — FastAPI Backend (http://localhost:8000)
cd backend
./venv/bin/uvicorn main:app --host 0.0.0.0 --port 8000 --reload

# Terminal 2 — React + Vite Frontend (http://localhost:5173)
cd frontend
npm run dev -- --host 0.0.0.0 --port 5173
```

---

## 4. Automated Test Suites

### A. Backend Unit & Integration Tests (Pytest + HTTPX)
```bash
cd backend
./venv/bin/pytest -v
```
Covers registration/login, role authorization, provider CRUD & ownership, duplicate review prevention, rating recalculation, verification approval/rejection, 55 MP districts, bounding-box search, phone masking, review replies/flagging, and audit logs (`7 passed`).

### B. Frontend TypeScript & Production Build
```bash
cd frontend
npm run build
```
Runs `tsc -b && vite build` to verify zero TypeScript errors and clean production bundling.

### C. End-to-End Browser Tests (Playwright + Headless Chromium)
```bash
cd frontend
npx playwright test --reporter=list
```
*(Requires both backend `:8000` and frontend `:5173` servers running. On Linux/WSL2, install Chromium OS libraries once with `sudo env "PATH=$PATH" npx playwright install-deps chromium`.)*

Covers (`8 passed`):
1. Homepage cascading State → City search and Explore results
2. Light / Dark mode toggle
3. Map View 3-tier hierarchy, navbar active pill, and switching back to Explore Services
4. Provider profile guest phone masking and fullscreen **Enlarge Map & ETA** modal
5. Citizen login and unmasked contact actions
6. Provider login and dashboard (`MP-BPL-ELEC-0001`)
7. Admin login, analytics dashboard, verifications, categories, and audit logs
8. Map Search: keyword filtering, **Search This Area**, and marker popup **View Profile**
