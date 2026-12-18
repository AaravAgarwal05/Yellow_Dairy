# Database Schema — Yellow Diary

Yellow Diary uses **PostgreSQL 16** (in Docker Compose) or **SQLite** (`backend/yellow_diary.db` for local dev) with **SQLAlchemy 2.0 ORM** and foreign-key enforcement (`PRAGMA foreign_keys=ON` for SQLite). Redis 7 is used for API/AI caching (`providers:*`, `ai:*`) and per-IP rate limiting (`rl:*`).

---

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    USERS ||--o| SERVICE_PROVIDERS : "owns profile"
    USERS ||--o{ REVIEWS : "writes"
    USERS ||--o{ VERIFICATION_REQUESTS : "reviews (admin)"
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
        string state_name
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
        datetime updated_at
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
        string provider_code UK "e.g. MP-BPL-ELEC-0001"
        int user_id FK,UK
        int category_id FK
        string business_name
        text description
        int experience_years
        float visiting_charge
        string phone
        string email
        string address
        string locality
        string city
        string district
        string state "2-letter State/UT code"
        string pincode
        float latitude
        float longitude
        string working_hours
        string profile_image_url
        enum availability "AVAILABLE | BUSY | ON_LEAVE"
        enum verification_status "UNVERIFIED | PENDING_VERIFICATION | VERIFIED | REJECTED | REVOKED"
        datetime verified_at
        datetime verification_expires_at
        float avg_rating
        int review_count
        float weighted_score
        boolean is_active
        datetime created_at
        datetime updated_at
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
        datetime updated_at
    }

    VERIFICATION_REQUESTS {
        int id PK
        int provider_id FK
        text description
        string reference_number
        text additional_info
        string id_proof_type
        string id_proof_path
        string address_proof_path
        string certificate_path
        enum status "PENDING_VERIFICATION | VERIFIED | REJECTED | REVOKED"
        text admin_remarks
        int reviewed_by FK
        datetime submitted_at
        datetime reviewed_at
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

---

## 2. Structured `provider_code` Specification

Every service provider receives a deterministic, unique, human-readable code in addition to their numeric primary key:

```text
<STATE>-<CITY>-<CATEGORY>-<SEQUENCE>
```

| Segment | Length | Examples | Source |
| :--- | :---: | :--- | :--- |
| `<STATE>` | 2 chars | `MP`, `MH`, `KA`, `DL`, `TN` | `INDIA_STATES` ISO-style code |
| `<CITY>` | 3 chars | `BPL`, `MUM`, `BLR`, `DEL`, `MAA` | `CITY_CODES` or first 3 letters |
| `<CATEGORY>` | 4 chars | `ELEC`, `PLMB`, `CARP`, `ACRP`, `RORP` | `CATEGORY_CODES` or first 4 chars |
| `<SEQUENCE>` | 4 digits | `0001`, `0002`, `0015` | Auto-incremented per prefix |

**Examples:**
- `MP-BPL-ELEC-0001` — First Electrician in Bhopal, Madhya Pradesh
- `MH-MUM-PLMB-0001` — First Plumber in Mumbai, Maharashtra
- `KA-BLR-ACRP-0001` — First AC Repair Technician in Bengaluru, Karnataka

Both `GET /api/v1/providers/{id}` and `GET /api/v1/providers/{provider_code}` resolve seamlessly via `resolve_provider()`.

---

## 3. Indexing & Performance Strategy

| Table | Index | Purpose |
| :--- | :--- | :--- |
| `users` | `email` (Unique), `phone` (Unique) | Fast login & duplicate-account prevention |
| `service_providers` | `ix_service_providers_provider_code` (Unique) | Instant lookup by structured `provider_code` |
| `service_providers` | `idx_provider_fast_search` `(category_id, city, district, verification_status, is_active)` | Composite index for multi-faceted directory filtering |
| `service_providers` | `state`, `city`, `locality`, `verification_status` | Individual filter indexes |
| `reviews` | `provider_id`, `citizen_id` | Fast review loading & duplicate-review checks |
| `verification_requests` | `provider_id`, `status` | Admin verification queue filtering |

---

## 4. Schema Evolution & Idempotent Seeding

- **`app/db/init_db.py`**: Runs `Base.metadata.create_all(bind=engine)` and applies safe additive column/index checks (`_ensure_column`) on startup so existing SQLite databases upgrade cleanly without data loss.
- **`app/db/seed.py`**: Safe to run repeatedly (`python -m app.db.seed`). Seeds:
  - `10` service categories
  - `36` Indian States/UTs (`india_states`) & `94` major cities (`india_cities`)
  - `55` Madhya Pradesh districts (`mp_districts`)
  - `2,820` demo service providers (3 per city × 94 cities × 10 categories) with varied verification statuses, availability, and locality coordinates
  - `15,510` demo reviews (5–6 reviews per provider across 1–5 stars, tags, replies, flagged samples) with recalculated `avg_rating` and Bayesian `weighted_score`
