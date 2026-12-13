# Business Requirements Document (BRD)
**Project Name:** Local Service Provider Directory – Madhya Pradesh (*MP SevaDirectory*)  
**Organization:** MPOnline Limited  

---

## 1. Document Control

| Field | Details |
| :--- | :--- |
| **Document Title** | Business Requirements Document – Local Service Provider Directory (MP) |
| **Document Version** | 1.0 (Final Submission Draft) |
| **Status** | Ready for Review & Sign-off |
| **Prepared By** | Aarav Agarwal (Intern, MPOnline Online Internship Program) |
| **Organization** | MPOnline Limited |
| **Date** | December 14, 2026 |
| **Intended Audience** | Internship Mentors, Project Evaluators, System Architects, Backend/Frontend Developers, QA Engineers |

### Revision History
| Version | Date | Author | Description |
| :--- | :--- | :--- | :--- |
| 0.1 | 2026-12-10 | Aarav Agarwal | Initial project scoping and feature outline |
| 1.0 | 2026-12-14 | Aarav Agarwal | Complete submission-ready BRD with geospatial architecture, RBAC, DB schema, and API specs |

---

## 2. Executive Summary

The **Local Service Provider Directory** is a full-stack, location-aware web platform designed to act as a digital "Yellow Pages" for verified local service providers—such as electricians, plumbers, carpenters, AC technicians, appliance repairers, and painters—across Madhya Pradesh.

Operating across 55 districts and 428 tehsils through a vast network of over 53,000 kiosks, MPOnline serves as Madhya Pradesh's primary digital citizen services ecosystem. Extending this trusted digital footprint to everyday local utility services solves a major gap in citizen convenience: finding reliable, nearby, and background-verified tradespeople without relying on word-of-mouth or unvetted classifieds.

The platform combines **interactive map-based discovery** (Leaflet / Google Maps API), **high-performance geospatial queries in Python** (FastAPI + PostgreSQL/PostGIS), a **transparent community rating and review system**, and a **strict administrative "Verified" badge workflow** to ensure safety, accountability, and trust for both urban and semi-urban citizens across Madhya Pradesh.

---

## 3. Business Background & Problem Statement

Citizens across Madhya Pradesh—especially in rapidly growing urban centers (Bhopal, Indore, Jabalpur, Gwalior, Ujjain) and tier-2/tier-3 towns—face recurring friction when hiring local home and technical service providers:

| Current Problem | Impact on Citizens & Providers | How This Platform Solves It |
| :--- | :--- | :--- |
| **Unorganized Discovery** | Citizens rely on informal word-of-mouth or outdated local directories; urgent repairs (e.g., power failure, water leakage) cause long delays. | Provides instant, radius-based geolocation search and an interactive map displaying nearby providers filtered by service category. |
| **Trust & Safety Deficit** | Inviting unverified technicians into homes poses security, overcharging, and workmanship risks. | Implements a formal **"Verified" Badge** granted only after KYC/identity and skill-document verification by platform administrators. |
| **Lack of Quality Transparency** | No standardized mechanism exists to compare past workmanship, punctuality, or pricing fairness. | Introduces a moderated 5-star rating and review system with weighted scoring to highlight consistently reliable professionals. |
| **Low Digital Visibility for Skilled Workers** | Skilled local electricians and plumbers lack affordable digital storefronts to reach nearby customers. | Offers a free, easy-to-use self-registration portal where providers manage their service area, working hours, contact info, and credentials. |

---

## 4. Business Objectives & Success Metrics (KPIs)

*Note: Target figures below represent proposed pilot benchmarks for an initial rollout in 2–3 major MP cities (e.g., Bhopal, Indore, Jabalpur) and require stakeholder validation prior to state-wide scaling.*

| Objective | Key Performance Indicator (KPI) | Proposed Target |
| :--- | :--- | :--- |
| **Fast Local Discovery** | Average time to find and contact a provider | $< 60$ seconds |
| **Geospatial Search Speed** | P95 API response time for radius-based spatial queries | $< 200$ ms |
| **High Trust & Verification** | Percentage of active listed providers holding a "Verified" badge | $\ge 70\%$ within 3 months of launch |
| **Verification Turnaround** | Average admin review time for KYC verification requests | $< 48$ business hours |
| **Search Relevance** | Zero-result search rate within major urban districts | $< 5\%$ |
| **Community Engagement** | Review submission rate per completed contact/inquiry | $\ge 25\%$ |

---

## 5. Stakeholders & Role-Based Access Control (RBAC)

### 5.1 Stakeholder Profiles
1. **Citizen (Guest / Registered User):** Searches for local service providers by category and location, views map pins and profiles, contacts providers, and submits ratings/reviews (registration required to post reviews).
2. **Service Provider:** Registers on the platform, creates and updates their business profile, pins their service location/radius, uploads KYC documents to apply for the "Verified" badge, and responds to customer reviews.
3. **Verification Officer / Moderator (Admin):** Reviews pending provider KYC submissions, approves or rejects "Verified" badge applications, moderates flagged reviews, and manages service categories.
4. **Super Administrator:** Manages system-wide configuration, admin accounts, district/tehsil master data, and audit logs.

### 5.2 Permission Matrix

| Module / Action | Guest | Registered Citizen | Service Provider | Verification Admin | Super Admin |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Search & View Providers on Map | Yes | Yes | Yes | Yes | Yes |
| View Contact Number / Call Provider | Limited (Masked) | Yes | Yes | Yes | Yes |
| Submit / Edit Own Reviews & Ratings | No | Yes | No | No | Yes |
| Flag Inappropriate Reviews | No | Yes | Yes (Own Profile) | Yes | Yes |
| Create / Edit Provider Business Profile | No | No | Yes (Own) | Yes (Any) | Yes |
| Upload KYC Documents for Verification | No | No | Yes (Own) | No | No |
| Approve / Reject / Revoke "Verified" Badge | No | No | No | Yes | Yes |
| Moderate / Delete Flagged Reviews | No | No | No | Yes | Yes |
| Manage Categories & MP District Data | No | No | No | No | Yes |
| View Audit Logs & System Analytics | No | No | No | Read-Only | Full |

---

## 6. Detailed Functional Requirements

### Module A: Authentication & User Management

* **FR-001 – User Registration & Role Selection**
  * **Description:** Users can register as either a *Citizen* or a *Service Provider* using email/mobile number and password.
  * **Validation:** Mobile number must follow Indian 10-digit format (`^[6-9]\d{9}$`); password must be at least 8 characters with uppercase, lowercase, number, and special character.
  * **Acceptance Criteria:** Account is created with a securely hashed password (bcrypt/Argon2), and a JWT access/refresh token pair is issued upon login.
* **FR-002 – Role-Based Session & JWT Authentication**
  * **Description:** Stateless authentication using short-lived JWT access tokens (30 mins) and HTTP-only refresh tokens (7 days).
  * **Acceptance Criteria:** Protected endpoints return `401 Unauthorized` without a valid token and `403 Forbidden` if the user's role lacks permission.

---

### Module B: Service Provider Onboarding & Profile Management

* **FR-003 – Provider Profile Creation**
  * **Description:** Service providers create a structured profile containing Business/Individual Name, Primary & Secondary Service Categories (e.g., Electrician, Plumber, AC Repair), Experience (years), Service Description, Base Visiting Charge (INR), Working Hours, District/Tehsil, Pin Code, and exact GPS Coordinates (`latitude`, `longitude`).
  * **Business Rule:** A provider's location can be set either by dropping a pin on the interactive map, using browser GPS, or geocoding their street address.
  * **Acceptance Criteria:** Profile is stored in PostgreSQL with a valid PostGIS `GEOGRAPHY(POINT, 4326)` geometry.
* **FR-004 – Availability Toggle**
  * **Description:** Providers can toggle their live status (`Available`, `Busy`, `On Leave`) to prevent unnecessary customer calls.
  * **Acceptance Criteria:** Updating status immediately reflects on search cards and map popups.

---

### Module C: Geolocation Search & Interactive Map Integration

* **FR-005 – Radius-Based Geolocation Search**
  * **Description:** Citizens search for providers within a selectable radius (e.g., `2 km`, `5 km`, `10 km`, `25 km`) from their current browser location (`navigator.geolocation`) or a manually selected city/locality in Madhya Pradesh.
  * **Business Rule:** Results must compute exact spherical distance in kilometers using PostGIS `ST_DWithin` and `ST_Distance`.
  * **Acceptance Criteria:** Only active providers within the specified radius are returned, accompanied by exact distance (e.g., *"1.8 km away"*).
* **FR-006 – Multi-Faceted Filtering & Sorting**
  * **Description:** Users can combine spatial search with filters: Service Category, District/City, **"Verified Only" toggle**, Minimum Rating (e.g., 4+ stars), and Availability. Sorting options: *Nearest First*, *Highest Rated*, *Verified + Nearest* (default composite ranking).
  * **Acceptance Criteria:** Filters execute in a single indexed SQL query without full table scans.
* **FR-007 – Interactive Map View & Bounding-Box Search**
  * **Description:** Display search results simultaneously as a list and as clustered pins on an interactive map (Leaflet with OpenStreetMap tiles, or Google Maps JS API).
  * **Interaction:** Clicking a map pin opens a summary card (Name, Category, Rating, Verified Badge, Distance, "View Profile" button). Moving/zooming the map triggers a *"Search This Area"* button that queries providers within the visible bounding box (`ST_MakeEnvelope`).
  * **Acceptance Criteria:** Map pins differentiate **Verified Providers** (e.g., blue/green badge icon) from **Unverified Providers** (standard grey pin) and use marker clustering when $>20$ pins overlap.

---

### Module D: "Verified" Badge Logic & KYC Workflow

The **"Verified" Badge** is a core trust mechanism and must not be self-assigned.

* **FR-008 – Verification Application Submission**
  * **Description:** A registered Service Provider submits a verification request by uploading:
    1. Government-issued Photo ID (Masked Aadhaar / PAN / Voter ID / Driving License).
    2. Proof of Address or MPOnline/Shop Establishment Registration (Gumasta License, if applicable).
    3. Optional Trade Certificate (e.g., ITI certificate for electricians) and a live profile photograph.
  * **Validation:** Allowed formats: `PDF`, `JPG`, `PNG`; maximum file size: `5 MB` per file.
  * **Acceptance Criteria:** Files are stored in private object storage (never publicly accessible via raw URLs), and provider status changes from `UNVERIFIED` to `PENDING_VERIFICATION`.
* **FR-009 – Admin Verification Review & State Machine**
  * **Description:** Verification Officers review submitted documents in a dedicated admin queue via time-limited signed URLs.
  * **Lifecycle States:**
    * `UNVERIFIED` $\rightarrow$ Initial state upon registration.
    * `PENDING_VERIFICATION` $\rightarrow$ Documents submitted, awaiting admin action.
    * `VERIFIED` $\rightarrow$ Approved by admin; public **"MP Verified"** badge displayed on profile, search cards, and map pins; `verified_at` and `expires_at` (valid for 12 months) recorded.
    * `REJECTED` $\rightarrow$ Admin provides mandatory rejection reason (e.g., *"Blurry ID document"*); provider can re-upload and re-apply.
    * `REVOKED` $\rightarrow$ Badge stripped by admin due to fraud, expired credentials, or repeated severe customer complaints.
  * **Acceptance Criteria:** Every state transition is logged in `audit_logs` with admin ID, timestamp, and reason.
* **FR-010 – Automatic Badge Expiry & Re-Verification**
  * **Description:** A scheduled background job checks `expires_at` daily. Providers receive a notification 15 days prior to expiry; if unrenewed past expiry, status automatically reverts to `UNVERIFIED`.
  * **Acceptance Criteria:** Expired badges are never displayed to citizens.

---

### Module E: Rating, Review & Trust System

* **FR-011 – Submit Rating & Review**
  * **Description:** Authenticated Citizens can rate a provider from `1` to `5` stars and write a text review (max 500 characters) with optional tags (e.g., *Punctual*, *Fair Pricing*, *Quality Work*).
  * **Business Rules:**
    * A user can submit only **one active review per provider** (they may edit their existing review).
    * Service providers **cannot** review their own profile.
  * **Acceptance Criteria:** Submitting a review updates the provider's aggregate rating and review count atomically.
* **FR-012 – Anti-Gaming Weighted Rating Calculation**
  * **Description:** To prevent a brand-new provider with a single 5-star review from outranking an established provider with 50 reviews averaging 4.8 stars, sorting by "Highest Rated" uses a **Bayesian Weighted Average**:
    $$\text{Weighted Score} = \frac{v}{v + m} R + \frac{m}{v + m} C$$
    Where $R$ = provider's average rating, $v$ = number of reviews for the provider, $m$ = minimum reviews threshold (e.g., `5`), and $C$ = platform-wide mean rating.
  * **Acceptance Criteria:** Providers are ranked fairly, and both raw average (e.g., `4.7 ★`) and total review count (`(42 reviews)`) are displayed clearly.
* **FR-013 – Provider Replies & Review Moderation**
  * **Description:** Providers may post one public reply per review. Citizens or providers can flag abusive/spam reviews, which enter the Admin Moderation Queue for approval or soft-deletion.
  * **Acceptance Criteria:** Soft-deleted reviews are excluded from the provider's aggregate rating recalculation.

---

### Module F: Admin Dashboard & Analytics

* **FR-014 – Administrative Overview Dashboard**
  * **Description:** Displays key operational metrics: Total Registered Providers, Pending Verifications, Verified vs. Unverified Ratio, District-wise Provider Distribution (across MP districts), and Flagged Reviews count.
  * **Acceptance Criteria:** Admins can filter metrics by district and service category.

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
| :--- | :--- | :--- |
| **NFR-001** | **Performance** | Geolocation radius queries over 50,000 provider records must return in **$< 200$ ms** (P95) using PostGIS GiST spatial indexes. |
| **NFR-002** | **Security & PII** | KYC documents must be encrypted at rest and served only to authorized Admins via short-lived (5-minute) pre-signed URLs. |
| **NFR-003** | **Scalability** | Architecture must support horizontal scaling of stateless FastAPI workers and handle all 55 districts of Madhya Pradesh. |
| **NFR-004** | **Usability & Mobile-First** | Responsive web design supporting mobile screens (360px+), as $>80\%$ of local service searches in India occur on smartphones. |
| **NFR-005** | **Accessibility & Localization** | UI should follow WCAG 2.1 AA contrast standards and be architected for future **Hindi + English (Bilingual)** i18n support. |
| **NFR-006** | **Data Integrity** | All coordinates must be validated against WGS84 bounds (Madhya Pradesh approximate bounding box: Lat $21.0^\circ\text{–}26.9^\circ\text{ N}$, Lon $74.0^\circ\text{–}82.8^\circ\text{ E}$). |
| **NFR-007** | **Auditability** | All verification approvals, rejections, badge revocations, and review deletions must be immutably recorded in `audit_logs`. |

---

## 8. System Architecture & Technology Stack

### 8.1 High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Client ["Frontend (React + TypeScript + Tailwind CSS)"]
        UI[Web App / Mobile Browser]
        Map[Leaflet.js / Google Maps Component]
        Geo[Browser Geolocation API]
    end

    subgraph Backend ["Backend API (Python + FastAPI)"]
        Auth[JWT Auth & RBAC Middleware]
        SearchAPI[Geospatial Search Service]
        ProviderAPI[Provider & KYC Service]
        ReviewAPI[Ratings & Moderation Service]
    end

    subgraph Data ["Data & Storage Layer"]
        PG[(PostgreSQL + PostGIS)]
        Redis[(Redis Cache / Rate Limiter)]
        Storage[(MinIO / S3 Private Bucket<br/>KYC Docs & Photos)]
    end

    subgraph External ["External Map & Geocoding Services"]
        Tiles[OpenStreetMap Tiles / Google Maps API]
        Geocoder[Nominatim / Google Geocoding API]
    end

    UI <-->|REST JSON / HTTPS| Auth
    Map <-->|Map Tiles| Tiles
    Auth --> SearchAPI & ProviderAPI & ReviewAPI
    SearchAPI -->|GeoAlchemy2 / ST_DWithin| PG
    SearchAPI <-->|Cache Hot Queries| Redis
    ProviderAPI --> PG
    ProviderAPI -->|Pre-signed Upload/Download| Storage
    ProviderAPI <-->|Address to Lat/Lon| Geocoder
    ReviewAPI --> PG
```

### 8.2 Recommended Technology Stack & Trade-off Analysis

| Layer | Recommended Choice | Alternative Considered | Rationale |
| :--- | :--- | :--- | :--- |
| **Backend Framework** | **Python + FastAPI** | Django / Flask | Native async support, automatic OpenAPI/Swagger docs, Pydantic validation, and seamless integration with Python geospatial libraries. |
| **Database & Spatial Engine** | **PostgreSQL + PostGIS + GeoAlchemy2** | MongoDB / SQLite + Haversine | PostGIS is the industry standard for relational + geospatial queries (`ST_DWithin`, `ST_Distance`, GiST indexes) without sacrificing ACID compliance. |
| **Map Frontend** | **Leaflet.js + React-Leaflet + OpenStreetMap** *(Primary)* | **Google Maps JavaScript API** | **Leaflet + OSM** is 100% open-source and free (zero billing/API-key risk for an internship submission). **Google Maps API** is supported via an abstracted Map Adapter if MPOnline provides a commercial API key for production. |
| **Geocoding** | **Nominatim (OSM) / Geopy** | Google Geocoding API | Free forward/reverse geocoding for Indian pin codes and MP cities during development; easily swappable in Python. |
| **Frontend Stack** | **React + Vite + TypeScript + Tailwind CSS** | Next.js | Fast SPA development, rich ecosystem for map clustering (`leaflet.markercluster`), and clean component architecture. |
| **File Storage** | **MinIO (S3-compatible) / Local Encrypted Storage** | Storing BLOBs in DB | Keeps PostgreSQL lightweight while enforcing private access to sensitive KYC documents. |

### 8.3 Geolocation Query Implementation in Python (FastAPI + PostGIS)

To guarantee high accuracy and fast spatial indexing, provider coordinates are stored as PostGIS `Geography(POINT, srid=4326)` (WGS84), where distance units are natively in meters:

```python
from geoalchemy2 import Geography
from geoalchemy2.functions import ST_DWithin, ST_Distance, ST_GeogFromText
from sqlalchemy import select

# Example: Find verified providers within `radius_km` of user's (lat, lon)
user_point = ST_GeogFromText(f"SRID=4326;POINT({user_lon} {user_lat})")

query = (
    select(
        ServiceProvider,
        (ST_Distance(ServiceProvider.location, user_point) / 1000.0).label("distance_km")
    )
    .where(
        ServiceProvider.is_active == True,
        ST_DWithin(ServiceProvider.location, user_point, radius_km * 1000)
    )
    .order_by("distance_km")
)
```
*Note: Always pass coordinates to PostGIS in `(longitude, latitude)` order, whereas Leaflet/Google Maps accept `[latitude, longitude]`.*

---

## 9. Database Schema Design

### 9.1 Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o| SERVICE_PROVIDERS : "registers as"
    USERS ||--o{ REVIEWS : "writes"
    USERS ||--o{ VERIFICATION_REQUESTS : "reviews (admin)"
    SERVICE_CATEGORIES ||--o{ SERVICE_PROVIDERS : "categorizes"
    MP_DISTRICTS ||--o{ SERVICE_PROVIDERS : "located in"
    SERVICE_PROVIDERS ||--o{ VERIFICATION_REQUESTS : "submits"
    SERVICE_PROVIDERS ||--o{ REVIEWS : "receives"
    USERS ||--o{ AUDIT_LOGS : "triggers"

    USERS {
        uuid id PK
        string full_name
        string phone UK
        string email UK
        string password_hash
        enum role "CITIZEN | PROVIDER | ADMIN | SUPER_ADMIN"
        boolean is_active
        timestamp created_at
    }

    SERVICE_CATEGORIES {
        int id PK
        string name UK
        string slug UK
        string icon_name
    }

    MP_DISTRICTS {
        int id PK
        string name UK
        string division
        float center_lat
        float center_lon
    }

    SERVICE_PROVIDERS {
        uuid id PK
        uuid user_id FK
        int category_id FK
        int district_id FK
        string business_name
        text description
        int experience_years
        decimal visiting_charge
        string address_line
        string pincode
        geography location "PostGIS POINT(4326)"
        enum verification_status "UNVERIFIED | PENDING | VERIFIED | REJECTED | REVOKED"
        timestamp verified_at
        timestamp verification_expires_at
        enum availability "AVAILABLE | BUSY | ON_LEAVE"
        float avg_rating
        int review_count
        float weighted_score
        boolean is_active
    }

    VERIFICATION_REQUESTS {
        uuid id PK
        uuid provider_id FK
        string id_proof_type
        string id_proof_url
        string address_proof_url
        string certificate_url
        enum status "PENDING | APPROVED | REJECTED"
        uuid reviewed_by FK
        text admin_remarks
        timestamp submitted_at
        timestamp reviewed_at
    }

    REVIEWS {
        uuid id PK
        uuid provider_id FK
        uuid citizen_id FK
        int rating "1-5"
        text comment
        text provider_reply
        boolean is_flagged
        boolean is_deleted
        timestamp created_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid actor_id FK
        string action
        string target_entity
        uuid target_id
        jsonb metadata
        timestamp created_at
    }
```

### 9.2 Key Indexing Strategy
* **Spatial Index:** `CREATE INDEX idx_providers_location ON service_providers USING GIST (location);` — essential for sub-200ms radius and bounding-box queries.
* **Composite Filter Index:** `(category_id, verification_status, is_active)` — optimizes filtered directory browsing.
* **Unique Review Constraint:** `UNIQUE (provider_id, citizen_id)` on `reviews` — prevents duplicate rating spam.

---

## 10. REST API Specification

| Method | Endpoint | Access Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new Citizen or Service Provider account. |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and return JWT access/refresh tokens. |
| `GET` | `/api/v1/providers/search` | Public | **Core Geolocation Endpoint.** Query params: `lat`, `lon`, `radius_km`, `category_id`, `district_id`, `verified_only`, `min_rating`, `sort_by`. |
| `GET` | `/api/v1/providers/bounds` | Public | Bounding-box search for map pan/zoom (`min_lat`, `max_lat`, `min_lon`, `max_lon`). |
| `GET` | `/api/v1/providers/{id}` | Public | Fetch full provider profile, verification status, distance, and paginated reviews. |
| `POST` | `/api/v1/providers` | Provider | Create provider profile with address & GPS coordinates. |
| `PATCH` | `/api/v1/providers/{id}` | Provider (Owner) | Update profile details, service charges, or availability status. |
| `POST` | `/api/v1/providers/{id}/verify` | Provider (Owner) | Upload KYC documents (multipart/form-data) to request the "Verified" badge. |
| `GET` | `/api/v1/admin/verifications` | Admin | List pending KYC verification requests with pre-signed document URLs. |
| `PATCH` | `/api/v1/admin/verifications/{req_id}` | Admin | Approve (`VERIFIED`), reject (`REJECTED`), or revoke (`REVOKED`) a provider's badge with remarks. |
| `POST` | `/api/v1/providers/{id}/reviews` | Citizen | Submit a 1–5 star rating and review. |
| `PATCH` | `/api/v1/reviews/{id}/reply` | Provider (Owner) | Post an official response to a citizen's review. |
| `POST` | `/api/v1/reviews/{id}/flag` | Citizen / Provider | Flag an abusive or fraudulent review for admin moderation. |
| `GET` | `/api/v1/meta/categories` | Public | Fetch list of service categories (Electrician, Plumber, etc.). |
| `GET` | `/api/v1/meta/districts` | Public | Fetch list of all 55 Madhya Pradesh districts with center coordinates. |

---

## 11. Security, Privacy & Compliance

1. **KYC Data Protection (DPDP Act Alignment):** Identity documents (Aadhaar/PAN) must never be exposed in public API responses or stored in public static folders. Aadhaar numbers collected for verification should be masked (displaying only the last 4 digits).
2. **Contact Number Privacy:** Guest (unauthenticated) users see masked phone numbers (e.g., `+91 98XXX-XX412`) to prevent automated scraping; logged-in citizens can click *"Show Number"* (rate-limited to 20 reveals/hour per user).
3. **API Rate Limiting:** Redis-backed rate limiting on authentication (`/login`) and geospatial search endpoints to prevent brute-force attacks and scraping.
4. **Input Validation & SQL Injection Prevention:** Strict Pydantic v2 schemas for all payloads and parameterized SQLAlchemy/GeoAlchemy2 queries.

---

## 12. Project Scope & Internship Implementation Roadmap

### 12.1 MVP vs. Phase 2 Scope

| Feature Area | MVP Scope (Final Internship Submission) | Phase 2 (Post-Internship Enhancements) |
| :--- | :--- | :--- |
| **Geolocation & Maps** | PostGIS radius search, Leaflet/OSM interactive map, marker clustering, district filters. | Live route directions, real-time provider GPS tracking, Google Maps API hybrid fallback. |
| **Verification** | Manual KYC document upload, Admin Approval Queue, "Verified" badge lifecycle & audit log. | Automated Aadhaar/DigiLocker e-KYC API integration, automated OCR document checks. |
| **Ratings & Reviews** | 1–5 star ratings, text reviews, Bayesian weighted sorting, provider replies, admin moderation. | Photo uploads in reviews, "Verified Booking" badge on reviews. |
| **Communication** | Direct Click-to-Call / WhatsApp deep link (`wa.me`). | In-app real-time chat and direct appointment booking/payment via MPOnline gateway. |

### 12.2 Realistic 4-Week Execution Plan (Solo Intern)

* **Week 1 – Foundation & Database:** Set up FastAPI project structure, Docker Compose (PostgreSQL + PostGIS + Redis), Alembic migrations, seed 55 MP districts and core service categories, implement JWT Auth & RBAC.
* **Week 2 – Geolocation Engine & Provider APIs:** Build Provider CRUD, PostGIS spatial queries (`ST_DWithin`, bounding box, composite ranking), and KYC file upload + Admin Verification Workflow.
* **Week 3 – Ratings System & Frontend UI:** Implement Rating/Review APIs with Bayesian scoring; build React + Tailwind frontend with interactive Leaflet map, custom Verified/Unverified pins, search filters, Provider Dashboard, and Admin Verification Panel.
* **Week 4 – Testing, Polish & Final Submission:** Write Pytest unit/integration tests (especially for spatial accuracy and RBAC), populate realistic demo data across Bhopal, Indore, and Jabalpur, deploy demo instance, and finalize documentation/presentation.

---

## 13. Risks & Mitigation Strategies

| Risk | Severity | Mitigation |
| :--- | :---: | :--- |
| **Inaccurate GPS Pins / Geocoding in Rural MP** | High | Allow providers to manually drag and drop a map pin on their exact shop/locality during onboarding rather than relying solely on address geocoding. |
| **Fake Reviews / Rating Manipulation** | Medium | Enforce 1 review per citizen per provider, block self-reviews, apply Bayesian weighted scoring, and provide a review-flagging queue for admins. |
| **Google Maps API Billing Overruns** | Medium | Default to **Leaflet.js + OpenStreetMap** (free & open-source) for the MVP, keeping the map layer modular so Google Maps can be swapped in if MPOnline supplies a production key. |
| **Stale / Inactive Provider Listings** | Medium | Implement a 12-month badge expiry and an availability toggle so inactive providers are automatically down-ranked. |

---

## 14. Acceptance Criteria & Definition of Done

The final internship submission will be considered complete when:
1. A citizen can open the web app, allow location access (or pick a city like Bhopal/Indore), select a category (e.g., *Electrician*), set a `5 km` radius, and view accurate nearby providers on both the **list view** and **interactive map** with exact distances.
2. A service provider can register, pin their location on the map, and upload KYC documents to enter the `PENDING_VERIFICATION` state.
3. An Admin can log in, inspect the uploaded KYC document, approve the provider, and verify that the **"Verified" badge** immediately appears on the provider's profile and map pin (and works with the *"Verified Only"* filter).
4. A logged-in citizen can submit a rating and review, which accurately recalculates the provider's average rating and weighted score, while blocking duplicate reviews.
5. All API endpoints are documented via FastAPI Swagger UI (`/docs`) and pass automated Pytest checks for geospatial accuracy and RBAC security.