# System Architecture — Yellow Diary

## 1. High-Level Overview

**Yellow Diary** is designed as a **modular monolithic full-stack application** with strict separation between the presentation layer (`frontend/`) and the API/data layer (`backend/`).

```mermaid
flowchart TB
    subgraph Client ["Client Browser (React 18 + TypeScript + Vite)"]
        Router["React Router v6 (Public + Protected Routes)"]
        Query["TanStack Query (Server State & Cache)"]
        Axios["Axios Client (JWT Interceptor)"]
        MapUI["Leaflet + React Leaflet (3-Tier & Fullscreen Map)"]
        Theme["ThemeContext (Light / Dark Mode)"]
    end

    subgraph Backend ["FastAPI Backend (/api/v1)"]
        Auth["Auth & RBAC Dependencies (PyJWT + bcrypt)"]
        Routes["API Routers (auth, providers, reviews, verification, admin, meta, ai)"]
        Services["Domain Services (provider_service, rating_service, ai_service)"]
        Geo["Geo & Core Utils (Haversine, Provider Code, Redis Cache, Rate Limiter)"]
    end

    subgraph Storage ["Persistence & AI Layer"]
        DB[("PostgreSQL 16 / SQLite\nSQLAlchemy 2.0 ORM")]
        Redis[("Redis 7\nCache & Rate Limits")]
        Ollama["Ollama Local LLM\n(qwen2.5:3b)"]
        KYC["Private KYC Directory\n(backend/private_kyc/)"]
    end

    subgraph External ["External Map & Geocoding (Client-Side)"]
        OSM["OpenStreetMap Tile Servers"]
        Nominatim["Nominatim Reverse Geocoding (Best-Effort)"]
    end

    Router --> Query --> Axios
    Axios <-->|"REST JSON + Bearer JWT"| Auth
    Auth --> Routes --> Services --> Geo
    Services <--> DB
    Routes <-->|"Signed FileResponse"| KYC
    MapUI <-->|"Map Tiles"| OSM
    MapUI -.->|"Optional GPS Address Fill"| Nominatim
```

---

## 2. Backend Modular Monolith Layers

The backend inside `backend/` is organized into clean, single-responsibility layers:

1. **`main.py`**: Application entrypoint, FastAPI lifespan (`init_db()`), CORS middleware, global 500 exception handler, `/health` probe, and `/api/v1` router registration.
2. **`app/core/`**:
   - `config.py`: Pydantic Settings (`Settings`) loading `.env` variables (`DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS`, `ACCESS_TOKEN_EXPIRE_MINUTES`).
   - `security.py`: `bcrypt` password hashing/verification, HS256 JWT access tokens, 7-day refresh tokens, and 5-minute HMAC-signed KYC document tokens.
3. **`app/models/`**: SQLAlchemy 2.0 declarative models (`User`, `ServiceCategory`, `MPDistrict`, `ServiceProvider`, `Review`, `VerificationRequest`, `AuditLog`) and enums (`UserRole`, `AvailabilityStatus`, `VerificationStatus`).
4. **`app/schemas/`**: Pydantic v2 request/response schemas with strict field validation (Indian 10-digit mobile regex, 6-digit pincode, coordinate bounds, password complexity).
5. **`app/services/`**:
   - `provider_service.py`: Shared search/filter/sort/pagination pipeline, bounding-box query (`search_providers_in_bounds`), structured `provider_code` generator/resolver, guest phone masking, and badge expiry evaluation.
   - `rating_service.py`: Transactional recalculation of `avg_rating`, `review_count`, and Bayesian `weighted_score`.
6. **`app/api/`**:
   - `deps.py`: `get_optional_user`, `get_current_user`, and `require_roles(...)` (with `SUPER_ADMIN` inheriting `ADMIN` permissions).
   - `routes/`: Modular route handlers (`auth.py`, `categories.py`, `meta.py`, `providers.py`, `reviews.py`, `provider_dashboard.py`, `verification.py`, `admin.py`).

---

## 3. Frontend Architecture

The frontend inside `frontend/src/` follows a feature-organized SPA architecture:

- **`contexts/AuthContext.tsx`**: Persists JWT + user metadata in `localStorage`, validates session via `GET /api/v1/auth/me` on mount, listens for `yd:unauthorized` events on `401`, and routes users to role-specific dashboards.
- **`contexts/ThemeContext.tsx`**: Class-based Light/Dark mode (`document.documentElement.classList`), persisted in `localStorage` (`yd_theme`).
- **`services/api.ts` & `services/endpoints.ts`**: Centralized Axios instance with automatic `Authorization: Bearer <token>` injection and strongly typed API modules (`authApi`, `categoriesApi`, `metaApi`, `providersApi`, `reviewsApi`, `providerDashboardApi`, `verificationApi`, `adminApi`).
- **`layouts/`**:
  - `PublicLayout.tsx`: Sticky `Navbar`, page outlet, and `Footer`.
  - `DashboardLayout.tsx`: Role-aware sidebar navigation for Citizen, Provider, and Admin portals.
- **`components/common/ProtectedRoute.tsx`**: Enforces authentication and `allowedRoles` on client routes.

---

## 4. Key End-to-End Request Flows

### 4.1 Authentication & Protected API Request

```mermaid
sequenceDiagram
    actor User
    participant UI as React SPA
    participant API as FastAPI (/api/v1/auth)
    participant DB as SQLite

    User->>UI: Submit email & password
    UI->>API: POST /auth/login
    API->>DB: Lookup User by email
    DB-->>API: User + password_hash
    API->>API: Verify bcrypt hash & is_active
    API-->>UI: 200 OK { access_token, refresh_token, user }
    UI->>UI: Store tokens in localStorage & redirect by role
    UI->>API: Subsequent request with Bearer access_token
    API->>API: Decode JWT & validate role via require_roles()
    API-->>UI: Protected resource JSON
```

### 4.2 Citizen Review & Bayesian Rating Recalculation

```mermaid
sequenceDiagram
    actor Citizen
    participant UI as ProviderDetailsPage
    participant API as /providers/{ref}/reviews
    participant Rating as rating_service.py
    participant DB as SQLite

    Citizen->>UI: Select 1-5 stars, tags, comment
    UI->>API: POST /providers/{ref}/reviews
    API->>DB: Verify provider exists & citizen != owner & no duplicate active review
    API->>DB: INSERT Review
    API->>Rating: recalculate_provider_ratings(db, provider.id)
    Rating->>DB: Aggregate COUNT, AVG(rating) & platform mean C
    Rating->>DB: Update provider.avg_rating, review_count, weighted_score
    API-->>UI: 201 Created (ReviewResponse)
    UI->>UI: Invalidate TanStack Query caches & refresh UI
```

### 4.3 Provider KYC Verification Lifecycle

```mermaid
sequenceDiagram
    actor Provider
    actor Admin
    participant API as /verification & /admin/verifications
    participant FS as private_kyc/
    participant DB as SQLite

    Provider->>API: POST /verification/upload (multipart docs)
    API->>FS: Save PDF/JPG/PNG (max 5 MB) with UUID filename
    API->>DB: Create VerificationRequest (PENDING_VERIFICATION)
    Admin->>API: GET /admin/verifications
    API-->>Admin: Requests + 5-min signed document URLs
    Admin->>API: GET /admin/verifications/{id}/document/id_proof?sig=...
    API-->>Admin: FileResponse (if signed JWT valid)
    Admin->>API: PATCH /admin/verifications/{id} { status: VERIFIED }
    API->>DB: Set verified_at, verification_expires_at (+365d), write AuditLog
```
