# Business Requirements Document (BRD)

**Project Name:** Yellow Diary  
**Tagline:** Find Trusted Local Services Near You.  

---

## 1. Document Control

| Field | Details |
| :--- | :--- |
| **Document Title** | Business Requirements Document – Yellow Diary (Local Service Provider Directory) |
| **Document Version** | 2.1 |
| **Status** | Finalized & Implemented |
| **Prepared By** | Aarav Agarwal |
| **Date** | December 18, 2026 |
| **Intended Audience** | Product Reviewers, System Architects, Backend/Frontend Developers, QA Engineers |

### Revision History
| Version | Date | Author | Description |
| :--- | :--- | :--- | :--- |
| 1.0 | 2026-12-10 | Aarav Agarwal | Initial project scoping and feature outline |
| 2.0 | 2026-12-14 | Aarav Agarwal | Complete Yellow Diary BRD covering pan-India coverage, structured provider IDs, 3-tier maps, KYC verification, RBAC, DB schema, and API specs |
| 2.1 | 2026-12-18 | Aarav Agarwal | Added AI Smart Search, AI Review Insights, Pre-Visit Safety Triage (Ollama `qwen2.5:3b`), rate limiting & prompt-injection security NFRs, Framer Motion UI/skeletons, and Docker (PostgreSQL + Redis + Cloudflare) stack |

---

## 2. Executive Summary

**Yellow Diary** is a full-stack, location-aware web platform designed to act as a modern digital "Yellow Pages" for local service providers—such as electricians, plumbers, carpenters, AC repair technicians, appliance repairers, painters, cleaners, mechanics, RO water purifier technicians, and pest control specialists—across **all 36 Indian States & Union Territories and 94 major cities**.

Citizens often face friction when hiring local home and technical professionals: unorganized discovery, unverified tradespeople, unclear pricing, and lack of trustworthy reviews. Yellow Diary solves this by combining:
- **Cascading State → City Search & Multi-Faceted Filtering**
- **3-Tier Hierarchical Interactive Maps** (Leaflet + OpenStreetMap: All India → State → City) and **Immersive Fullscreen Live ETA View**
- **Structured, Indexed Provider IDs** (`<STATE>-<CITY>-<CATEGORY>-<SEQ>`, e.g., `MP-BPL-ELEC-0001`)
- **Transparent Community Ratings & Reviews** with Bayesian weighted scoring
- **Admin-Controlled Verification & Private KYC Workflow**
- **Site-Wide Light & Dark Mode UI**

---

## 3. Business Background & Problem Statement

| Current Problem | Impact on Citizens & Providers | How Yellow Diary Solves It |
| :--- | :--- | :--- |
| **Unorganized Discovery** | Citizens rely on word-of-mouth or unvetted classifieds; urgent repairs (power failure, water leaks) cause delays. | Provides instant cascading State → City search, radius filtering, bounding-box map search, and direct Call/WhatsApp links. |
| **Trust & Safety Deficit** | Inviting unverified technicians into homes poses safety, overcharging, and workmanship risks. | Implements an admin-controlled **Verified** badge (`UNVERIFIED`, `PENDING_VERIFICATION`, `VERIFIED`, `REJECTED`, `REVOKED`) backed by private KYC document review. |
| **Lack of Quality Transparency** | No standardized way to compare workmanship, punctuality, or visiting charges. | Introduces a moderated 1–5 star review system with tags, provider replies, and Bayesian weighted scoring alongside transparent visiting charges in INR. |
| **Low Digital Visibility for Skilled Workers** | Local technicians lack affordable digital storefronts to reach nearby customers. | Offers a free self-service provider portal with GPS onboarding, availability toggles (`Available`, `Busy`, `On Leave`), and review management. |

---

## 4. Business Objectives & Success Metrics (KPIs)

| Objective | Key Performance Indicator (KPI) | Target |
| :--- | :--- | :--- |
| **Fast Local Discovery** | Average time to find and contact a service provider | $< 60$ seconds |
| **Fast Indexed Search** | P95 API response time for filtered directory & `provider_code` queries | $< 200$ ms |
| **High Trust & Verification** | Verified badge lifecycle enforcement with 12-month expiry checks | $100\%$ admin-controlled |
| **Zero-Spam Review Integrity** | Duplicate review and self-review prevention | $100\%$ enforced in backend |
| **Pan-India Geographic Coverage** | Coverage across Indian States/UTs and major cities | $36$ States/UTs, $94$ cities |
| **Cross-Device Usability** | Responsive mobile-first UI with Light and Dark mode support | Desktop, tablet & mobile |

---

## 5. Stakeholders & Role-Based Access Control (RBAC)

### 5.1 Stakeholder Profiles
1. **Guest (Unauthenticated Visitor):** Browses categories, searches providers, explores the 3-tier map, views profiles and reviews, and sees masked provider phone numbers.
2. **Citizen (Registered User):** Logs in to reveal full provider contact numbers, call/WhatsApp directly, submit and edit their own reviews with tags, and flag inappropriate reviews.
3. **Service Provider:** Registers, creates/edits their business profile with GPS coordinates, toggles live availability, replies to customer reviews, and uploads KYC documents to apply for verification.
4. **Admin / Super Admin:** Reviews KYC submissions via 5-minute signed URLs, approves/rejects/revokes verified badges, runs badge expiry checks, moderates flagged reviews, manages service categories, views Recharts analytics, and inspects immutable audit logs.

### 5.2 Permission Matrix

| Module / Action | Guest | Citizen | Service Provider | Admin / Super Admin |
| :--- | :---: | :---: | :---: | :---: |
| Search & View Providers on List / 3-Tier Map | Yes | Yes | Yes | Yes |
| View Full Contact Number / Call / WhatsApp | No (Masked) | Yes | Yes | Yes |
| Submit / Edit Own Reviews & Tags | No | Yes | No | No |
| Flag Inappropriate Reviews | No | Yes | Yes | Yes |
| Create / Edit Provider Business Profile | No | No | Yes (Own) | No |
| Toggle Availability (`Available`/`Busy`/`On Leave`) | No | No | Yes (Own) | No |
| Post Public Reply to Customer Review | No | No | Yes (Own) | No |
| Upload KYC Documents for Verification | No | No | Yes (Own) | No |
| Approve / Reject / Revoke "Verified" Badge | No | No | No | Yes |
| Moderate / Soft-Delete Flagged Reviews | No | No | No | Yes |
| Manage Service Categories & View Audit Logs | No | No | No | Yes |

---

## 6. Detailed Functional Requirements

### Module A: Authentication & User Management

* **FR-001 – User Registration & Password Complexity**
  * **Description:** Users register as `CITIZEN` or `PROVIDER` using full name, email, 10-digit Indian mobile number, and password.
  * **Validation:** Mobile number must match `^(?:\+91[\-\s]?)?[6-9]\d{9}$`; password must be at least 8 characters and contain uppercase, lowercase, digit, and special character.
  * **Acceptance Criteria:** Account is stored with a `bcrypt` salted hash; duplicate email or phone returns `409 Conflict`.
* **FR-002 – JWT Access & Refresh Token Authentication**
  * **Description:** Stateless authentication using HS256 JWT access tokens and 7-day refresh tokens (`/api/v1/auth/refresh`).
  * **Acceptance Criteria:** Protected endpoints return `401 Unauthorized` without a valid access token and `403 Forbidden` if the user's role lacks permission.

---

### Module B: Service Provider Onboarding, Structured IDs & Profile Management

* **FR-003 – Provider Profile Creation & Structured `provider_code`**
  * **Description:** Providers create a profile with Business Name, Service Category, Experience (years), Description, Visiting Charge (INR), Working Hours, State/UT, City, District, Pincode (6 digits), Street Address, Locality, and GPS Coordinates (`latitude`, `longitude`).
  * **Structured ID Rule:** Every provider is automatically assigned a unique, indexed code: `<STATE>-<CITY>-<CATEGORY>-<SEQ>` (e.g., `MP-BPL-ELEC-0001`, `MH-MUM-PLMB-0001`).
  * **Location Selection:** Providers can use **Use Current GPS Location** (browser geolocation + best-effort Nominatim reverse geocoding), pick a State → Major City preset, or click directly on the embedded Leaflet map.
  * **Acceptance Criteria:** Profile is accessible via both `/providers/{id}` and `/providers/{provider_code}`.
* **FR-004 – Availability Toggle**
  * **Description:** Providers toggle live status (`AVAILABLE`, `BUSY`, `ON_LEAVE`) from their dashboard.
  * **Acceptance Criteria:** Status updates immediately reflect on search cards, provider profiles, and map popups.

---

### Module C: Cascading Search, Geolocation & 3-Tier Interactive Map

* **FR-005 – Cascading State → City Search & Multi-Faceted Filtering**
  * **Description:** Both Homepage and Explore Services feature a cascading **State → City** selector (the City dropdown remains disabled until a State is chosen, then displays only major cities of that state).
  * **Filters & Sorting:** Combine keyword (`q`, including `provider_code`), Category, State, City, Minimum Rating, **Verified Only**, Availability, Max Visiting Charge, and Radius (`2 km`, `5 km`, `10 km`, `25 km`, `50 km`). Sort by `highest_rated` (Bayesian `weighted_score`), `verified_first`, `lowest_charge`, or `nearest` (Haversine distance).
  * **Acceptance Criteria:** Filters execute in database-backed REST queries with pagination (`page`, `limit`).
* **FR-006 – 3-Tier Hierarchical Map View (`/explore?view=map`)**
  * **Description:** Displays providers on an interactive Leaflet/OpenStreetMap canvas with three zoom tiers:
    1. **India View (Default):** Shows 1 highest-rated provider per State/UT across all 36 states.
    2. **State View:** Selecting a State smoothly zooms (`flyToBounds`), renders a raised animated state highlight (`yd-raised-zone`), and shows 1 top verified provider per major city.
    3. **City View:** Selecting a City zooms to city scale (`zoom: 12`), renders a raised city highlight, and shows the top 30 providers distributed across city localities.
  * **Bounding-Box & Clustering:** Panning/zooming surfaces a **"Search This Area"** button (`GET /api/v1/providers/bounds`), and dense views (`> 40` pins) automatically cluster into clickable count markers.
* **FR-007 – Immersive Fullscreen Map & Live ETA**
  * **Description:** On any provider profile, clicking **Enlarge Map & ETA** opens a full-viewport map portal with live GPS detection, animated dashed route line, Haversine distance (`km`), estimated arrival time (`ETA`), and a floating contact/details card.

---

### Module D: "Verified" Badge & Private KYC Workflow

* **FR-008 – KYC Verification Request & Document Upload**
  * **Description:** Providers submit a verification request with description, ID proof type, optional registration/reference number, and optional KYC files (`id_proof`, `address_proof`, `certificate`; `PDF`, `JPG`, `PNG`; max `5 MB` each) via `POST /api/v1/verification/upload`.
  * **Acceptance Criteria:** Files are stored in `backend/private_kyc/` (never publicly exposed) and provider status transitions from `UNVERIFIED` to `PENDING_VERIFICATION`.
* **FR-009 – Admin Verification Review, Signed URLs & State Machine**
  * **Description:** Admins inspect uploaded documents via 5-minute HMAC-signed URLs and transition status:
    * `UNVERIFIED` → Initial state upon profile creation.
    * `PENDING_VERIFICATION` → Submitted for admin review.
    * `VERIFIED` → Approved by admin; `verified_at` and `verification_expires_at` (+365 days) recorded.
    * `REJECTED` → Rejected with mandatory admin remarks; provider can re-submit.
    * `REVOKED` → Verified badge revoked by admin with mandatory remarks.
  * **Acceptance Criteria:** Every decision writes an immutable entry to `audit_logs`.
* **FR-010 – Badge Expiry Check**
  * **Description:** Expired badges (`verification_expires_at < now`) are treated as `UNVERIFIED` on read and can be batch-expired via `POST /api/v1/admin/verifications/expire-check`.

---

### Module E: Ratings, Reviews & Trust System

* **FR-011 – Submit, Tag & Edit Reviews**
  * **Description:** Authenticated Citizens submit 1–5 star ratings, text comments (max 500 chars), and quick tags (*Punctual*, *Fair Pricing*, *Quality Work*, *Polite*, *Clean Execution*).
  * **Business Rules:** One active review per citizen per provider (editable); self-reviews are blocked (`403 Forbidden`).
* **FR-012 – Bayesian Weighted Rating Calculation**
  * **Description:** Ranks providers fairly using:
    $$\text{Weighted Score} = \frac{v}{v + m} R + \frac{m}{v + m} C$$
    where $R$ = provider average rating, $v$ = provider review count, $m = 5$ (minimum threshold), and $C$ = platform-wide mean rating.
* **FR-013 – Provider Replies, Flagging & Moderation**
  * **Description:** Providers can post one public reply per review (`PATCH /api/v1/reviews/{id}/reply`). Authenticated users can flag reviews (`POST /api/v1/reviews/{id}/flag`) for admin soft-deletion (`DELETE /api/v1/admin/reviews/{id}`), which excludes the review and recalculates ratings.

---

### Module F: Admin Dashboard, Analytics & Theme

* **FR-014 – Admin Analytics & Management**
  * **Description:** Displays live KPIs (Total Providers, Verified Providers, Pending Verifications, Total Citizens, Total Reviews, Avg Platform Rating) and Recharts visualizations (by Category, City, Verification Status, Rating Distribution) with District and Category filters, plus dedicated pages for Verification Requests, Provider Management, Review Moderation, Category Management, and Audit Logs.
* **FR-015 – Light & Dark Mode**
  * **Description:** Site-wide class-based Light/Dark mode toggle in the navbar persisted in `localStorage` (`yd_theme`), including dark-mode-styled Leaflet popups and map tiles.

---

### Module G: AI-Powered Discovery, Insights & Safety Triage

* **FR-016 – Natural-Language Smart Search ("Smart Triage")**
  * **Description:** Default search experience on Home and Explore pages. Parses plain-English citizen queries (e.g., *"My split AC is leaking water in Mumbai under ₹500 verified"*) into structured directory filters (`category_id`, `state`, `city`, `max_charge`, `verified_only`, `keywords`) using local Ollama (`qwen2.5:3b`), cached in Redis (`ai:parse:*`), with weighted word-boundary heuristic fallback.
* **FR-017 – AI Review Insights ("What Citizens Say")**
  * **Description:** Displays an executive summary card on each provider's profile (`GET /api/v1/ai/providers/{provider_id}/review-insights`) featuring key strengths, recurring feedback, and exact positive/neutral/critical sentiment percentages across active reviews. Automatically invalidates its Redis cache (`ai:review-summary:{provider_id}`) on review creation, edit, or deletion.
* **FR-018 – Pre-Visit Issue Triage & Safety Tips**
  * **Description:** Analyzes an issue description (`POST /api/v1/ai/triage`), recommends the matching technician category (with 1-click filter application), assigns an urgency level (`LOW`, `MEDIUM`, `HIGH`), and displays actionable pre-visit safety precautions plus a `112` emergency disclaimer.

---

### Module H: Modern Material UI, Motion & Containerized Deployment

* **FR-019 – Framer Motion Transitions & Shimmer Skeletons**
  * **Description:** Material-eased page entrances (`MotionPage`), staggered card grids (`MotionStaggerGrid`), `AnimatePresence` transitions for search mode toggles, safety triage cards, and `ConfirmDialog` modals, plus layout-matched `.yd-shimmer` skeleton loaders (`ProviderCardSkeleton`, `CategoryCardSkeleton`, `ProviderDetailsSkeleton`).
* **FR-020 – Full-Stack Docker Compose & Public Tunnel**
  * **Description:** Multi-container orchestration (`postgres`, `redis`, `backend`, `frontend`, `cloudflared`) with PostgreSQL persistence, Redis API/AI caching, host Ollama integration (`host.docker.internal:11434`), and automatic Cloudflare Quick Tunnel public URLs.

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
| :--- | :--- | :--- |
| **NFR-001** | **Performance & Caching** | Composite indexes on `(category_id, city, district, verification_status, is_active)` and `provider_code`, paired with Redis caching (`providers:*`, `ai:parse:*`, `ai:review-summary:*`, `ai:triage:*`), ensure sub-second repeat queries. |
| **NFR-002** | **Security & Privacy** | Passwords hashed with `bcrypt`; guest phone numbers masked; KYC files stored privately and served only via 5-minute signed JWT URLs. |
| **NFR-003** | **AI Rate Limiting & Hardening** | Per-IP Redis-backed rate limiting (`30–40 req/min`) on `/api/v1/ai/*` endpoints; control-character sanitization; untrusted-data prompt isolation; strict Pydantic and DB-category validation of LLM outputs. |
| **NFR-004** | **AI Resilience & Fallback** | All Ollama calls enforce a `15s` timeout and fall back deterministically to heuristic/category-safety rules if Ollama is offline or busy, preventing UI hangs. |
| **NFR-005** | **Responsive Design** | Mobile-first responsive layout across desktop, tablet, and smartphone viewports. |
| **NFR-006** | **Accessibility & Motion** | High-contrast text, badges, and map popups in Light/Dark themes, plus `<MotionConfig reducedMotion="user">` respecting OS reduced-motion preferences. |
| **NFR-007** | **Data Integrity** | Strict Pydantic v2 validation for coordinates (`-90..90`, `-180..180`), Indian phone numbers, 6-digit pincodes, and non-negative charges/experience. |
| **NFR-008** | **Auditability** | Verification approvals, rejections, revocations, expirations, provider status updates, category creations, and review removals are logged in `audit_logs`. |

---

## 8. System Architecture & Technology Stack

### 8.1 High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Client ["Frontend (React 18 + TypeScript + Vite + Tailwind CSS)"]
        UI[Web App / Mobile Browser]
        Map[Leaflet + React-Leaflet 3-Tier & Fullscreen Maps]
        Query[TanStack Query + Axios JWT Client]
    end

    subgraph Backend ["Backend API (Python 3.11+ / FastAPI)"]
        Auth[PyJWT Auth + bcrypt + RBAC]
        SearchAPI[Search, Bounds & 3-Tier Map Service]
        ProviderAPI[Provider & Private KYC Service]
        ReviewAPI[Ratings, Replies & Moderation Service]
    end

    subgraph Data ["Persistence Layer"]
        DB[(SQLite: yellow_diary.db\nSQLAlchemy 2.0 ORM)]
        KYC[(Private KYC Storage\nbackend/private_kyc/)]
    end

    subgraph External ["External Map & Geocoding"]
        OSM[OpenStreetMap Tiles]
        Nominatim[Nominatim Reverse Geocoding]
    end

    UI --> Query
    Query <-->|REST JSON / Bearer JWT| Auth
    Auth --> SearchAPI & ProviderAPI & ReviewAPI
    SearchAPI & ProviderAPI & ReviewAPI <--> DB
    ProviderAPI <-->|5-min Signed FileResponse| KYC
    Map <-->|Map Tiles| OSM
    Map -.->|Best-Effort GPS Address Fill| Nominatim
```

### 8.2 Technology Stack

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Framer Motion | Fast SPA development, strict type safety, Material-style transitions, and responsive Light/Dark UI. |
| **State & Forms** | TanStack Query, Axios, React Hook Form, Zod | Server-state caching/invalidation and schema-validated forms. |
| **Maps & Charts** | Leaflet, React Leaflet, OpenStreetMap, Recharts | Zero-API-key interactive maps and live admin analytics charts. |
| **Backend** | Python 3.11+, FastAPI, Uvicorn, Pydantic v2 | Async-ready REST APIs, automatic OpenAPI docs (`/docs`), strict validation. |
| **Database & Cache** | PostgreSQL 16 (Docker) / SQLite (Local), SQLAlchemy 2.0, Redis 7 | Relational integrity with composite indexes, plus Redis response caching and rate limiting. |
| **Local AI** | Ollama (`qwen2.5:3b`) + Heuristic Fallback | Privacy-preserving local LLM for Smart Search, Review Insights, and Safety Triage. |
| **Infra & Tunnel** | Docker Compose, Nginx, Cloudflare Tunnel | Reproducible 5-container stack with instant public HTTPS preview URLs. |
| **Auth & Testing** | PyJWT, bcrypt, Pytest, HTTPX, Playwright | Secure token auth and full backend + headless browser E2E test coverage. |

---

## 9. Database Schema Design

### 9.1 Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| SERVICE_PROVIDERS : "owns"
    USERS ||--o{ REVIEWS : "writes"
    USERS ||--o{ VERIFICATION_REQUESTS : "reviews"
    USERS ||--o{ AUDIT_LOGS : "triggers"
    INDIA_STATES ||--o{ INDIA_CITIES : "contains"
    SERVICE_CATEGORIES ||--o{ SERVICE_PROVIDERS : "categorizes"
    SERVICE_PROVIDERS ||--o{ REVIEWS : "receives"
    SERVICE_PROVIDERS ||--o{ VERIFICATION_REQUESTS : "submits"

    INDIA_STATES {
        int id PK
        string code UK
        string name UK
    }

    INDIA_CITIES {
        int id PK
        string name
        string code
        int state_id FK
        string state_code
        float latitude
        float longitude
    }

    USERS {
        int id PK
        string full_name
        string email UK
        string phone UK
        string password_hash
        enum role "CITIZEN | PROVIDER | ADMIN | SUPER_ADMIN"
        boolean is_active
        datetime created_at
    }

    SERVICE_CATEGORIES {
        int id PK
        string name UK
        string slug UK
        text description
        string icon_name
        boolean is_active
    }

    MP_DISTRICTS {
        int id PK
        string name UK
        string division
        float center_lat
        float center_lon
    }

    SERVICE_PROVIDERS {
        int id PK
        string provider_code UK "STATE-CITY-CAT-SEQ"
        int user_id FK,UK
        int category_id FK
        string business_name
        text description
        int experience_years
        float visiting_charge
        string phone
        string address
        string locality
        string city
        string district
        string state "2-letter State/UT code"
        string pincode
        float latitude
        float longitude
        enum availability "AVAILABLE | BUSY | ON_LEAVE"
        enum verification_status "UNVERIFIED | PENDING_VERIFICATION | VERIFIED | REJECTED | REVOKED"
        datetime verified_at
        datetime verification_expires_at
        float avg_rating
        int review_count
        float weighted_score
        boolean is_active
    }

    VERIFICATION_REQUESTS {
        int id PK
        int provider_id FK
        text description
        string reference_number
        string id_proof_type
        string id_proof_path
        string address_proof_path
        string certificate_path
        enum status "PENDING_VERIFICATION | VERIFIED | REJECTED | REVOKED"
        int reviewed_by FK
        text admin_remarks
        datetime submitted_at
        datetime reviewed_at
    }

    REVIEWS {
        int id PK
        int provider_id FK
        int citizen_id FK
        int rating "1-5"
        text comment
        string tags
        text provider_reply
        datetime replied_at
        boolean is_flagged
        boolean is_deleted
        datetime created_at
    }

    AUDIT_LOGS {
        int id PK
        int actor_id FK
        string action
        string target_entity
        int target_id
        text details
        datetime created_at
    }
```

### 9.2 Key Indexing Strategy
- **`ix_service_providers_provider_code`**: Unique index on `provider_code` for instant lookup by structured ID.
- **`idx_provider_fast_search`**: Composite index on `(category_id, city, district, verification_status, is_active)` for fast filtered directory queries.
- **Individual Indexes**: `users.email`, `users.phone`, `service_providers.state`, `service_providers.city`, `service_providers.locality`, `reviews.provider_id`, `reviews.citizen_id`.

---

## 10. REST API Specification (`/api/v1`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register Citizen or Provider with password complexity & Indian phone validation. |
| `POST` | `/api/v1/auth/login` | Public | Authenticate and receive JWT `access_token` & `refresh_token`. |
| `POST` | `/api/v1/auth/refresh` | Public | Exchange `refresh_token` for a new token pair. |
| `GET` | `/api/v1/auth/me` | Authenticated | Fetch current user profile. |
| `GET` | `/api/v1/categories` | Public | List active categories with live `provider_count`. |
| `GET` | `/api/v1/meta/states` | Public | List all 36 Indian States & Union Territories. |
| `GET` | `/api/v1/meta/cities` | Public | List 94 major cities (optional `?state=` filter). |
| `GET` | `/api/v1/meta/districts` | Public | List 55 MP districts with center coordinates. |
| `GET` | `/api/v1/providers` | Public / Optional | Paginated search (`q`, `category_id`, `state`, `city`, `radius_km`, `verified_only`, `sort_by`, etc.). |
| `GET` | `/api/v1/providers/bounds` | Public / Optional | Bounding-box map search (`min_lat`, `max_lat`, `min_lon`, `max_lon`). |
| `GET` | `/api/v1/providers/map-hierarchy` | Public / Optional | 3-tier map pins (India / State / City) with all search filters. |
| `GET` | `/api/v1/providers/{provider_ref}` | Public / Optional | Fetch provider by numeric `id` or structured `provider_code` (masks phone for guests). |
| `POST` | `/api/v1/providers` | Provider | Create provider profile with auto-generated `provider_code`. |
| `PATCH` | `/api/v1/providers/{id}` | Provider (Owner) | Update own provider profile. |
| `GET/POST` | `/api/v1/providers/{provider_ref}/reviews` | Public / Citizen | List reviews or submit 1–5 star review with tags. |
| `PATCH/DELETE` | `/api/v1/reviews/{id}` | Citizen (Owner) / Admin | Edit or soft-delete review and recalculate ratings. |
| `PATCH` | `/api/v1/reviews/{id}/reply` | Provider (Owner) | Post public reply to a customer review. |
| `POST` | `/api/v1/reviews/{id}/flag` | Authenticated | Flag review for admin moderation. |
| `POST` | `/api/v1/verification/upload` | Provider | Upload KYC documents (`PDF/JPG/PNG`, max `5 MB`) and request verification. |
| `GET` | `/api/v1/admin/verifications` | Admin | List verification requests with 5-minute signed KYC document URLs. |
| `PATCH` | `/api/v1/admin/verifications/{id}` | Admin | Approve (`VERIFIED`), reject (`REJECTED`), or revoke (`REVOKED`) badge. |
| `GET` | `/api/v1/admin/dashboard` | Admin | Platform KPIs and Recharts analytics (optional `district`, `category_id` filters). |
| `GET` | `/api/v1/admin/audit-logs` | Admin | View immutable administrative audit logs. |
| `POST` | `/api/v1/ai/parse-search` | Public (Rate-Limited) | Parse natural-language search queries into structured directory filters (Ollama + Redis + heuristic). |
| `GET` | `/api/v1/ai/providers/{provider_id}/review-insights` | Public (Rate-Limited) | Generate "What Citizens Say" summary, strengths, recurring feedback, and sentiment breakdown. |
| `POST` | `/api/v1/ai/triage` | Public (Rate-Limited) | Triage issue urgency (`LOW`/`MEDIUM`/`HIGH`), recommend category, and return pre-visit safety tips. |

---

## 11. Acceptance Criteria & Definition of Done

1. **Cascading Discovery & AI Smart Search**: Users can use natural-language Smart Search (default on Home & Explore) or cascading State/City/Category filters to discover providers with structured `provider_code` badges and pre-visit safety tips.
2. **3-Tier & Fullscreen Maps**: Users can browse India → State → City tiers on Map View, zoom/pan freely, trigger **"Search This Area"**, and open **Enlarge Map & ETA** for live GPS distance and ETA.
3. **Privacy, Reviews & AI Insights**: Guests see masked phone numbers; logged-in citizens can call/WhatsApp, view AI Review Insights ("What Citizens Say"), submit/edit tagged reviews, and flag reviews; providers can reply to reviews and capture GPS coordinates.
4. **Admin & Verification**: Admins can inspect private KYC documents via signed URLs, approve/reject/revoke badges, moderate reviews, manage categories, and view analytics & audit logs.
5. **Automated Verification**: Backend Pytest suite (`11 passed`), frontend TypeScript/Vite build, and Playwright headless Chromium E2E suite (`11 passed`) all pass cleanly.
