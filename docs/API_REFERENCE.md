# REST API Reference — Yellow Diary (`/api/v1`)

Base URL (local): `http://localhost:8000/api/v1`  
Interactive Swagger UI: `http://localhost:8000/docs`

All authenticated endpoints require `Authorization: Bearer <access_token>`.

---

## 1. Health Check

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Returns `{ "status": "ok", "app": "Yellow Diary" }` |

---

## 2. Authentication (`/api/v1/auth`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register as `CITIZEN` or `PROVIDER`. Validates Indian phone & password complexity. Returns `access_token`, `refresh_token`, `user`. |
| `POST` | `/auth/login` | Public | Authenticate with `email` & `password`. Returns `200 OK` with `access_token`, `refresh_token`, `user`. |
| `POST` | `/auth/refresh` | Public | Exchange a valid `refresh_token` for a fresh `access_token` & `refresh_token`. |
| `GET` | `/auth/me` | Authenticated | Returns the current active user profile (excludes `password_hash`). |

---

## 3. Categories & Location Metadata (`/api/v1/categories`, `/api/v1/meta`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/categories` | Public | List all active service categories with live `provider_count`. |
| `GET` | `/categories/{category_id}` | Public | Get a single category with `provider_count`. |
| `GET` | `/meta/states` | Public | List all 36 Indian States & Union Territories (`code`, `name`). |
| `GET` | `/meta/cities` | Public | List 94 major Indian cities (`name`, `code`, `state_code`, `latitude`, `longitude`). Optional `?state=MH` filter. |
| `GET` | `/meta/districts` | Public | List all 55 Madhya Pradesh districts with division and center coordinates. |

---

## 4. Service Providers (`/api/v1/providers`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/providers` | Public / Optional | Paginated directory search. Alias: `GET /providers/search`. |
| `GET` | `/providers/featured` | Public / Optional | Top verified providers ordered by `weighted_score`. Query: `limit` (1–20). |
| `GET` | `/providers/bounds` | Public / Optional | Bounding-box map query (`min_lat`, `max_lat`, `min_lon`, `max_lon`, `category_id`, `verified_only`). |
| `GET` | `/providers/map-hierarchy` | Public / Optional | 3-tier map pins: All India (1/state), State (1/city), or City (top 30). Supports `q`, `state`, `city`, `category_id`, `min_rating`, `verified_only`, `availability`, `max_charge`. |
| `GET` | `/providers/{provider_ref}` | Public / Optional | Fetch provider by numeric `id` **or** structured `provider_code` (e.g. `MP-BPL-ELEC-0001`). |
| `POST` | `/providers` | `PROVIDER` | Create provider profile (auto-generates `provider_code`, forces `verification_status=UNVERIFIED`). |
| `PATCH` | `/providers/{provider_id}` | `PROVIDER` (Owner) | Update own provider profile. Returns `403` if not owner. |

**Supported Query Parameters on `GET /providers`:**
- `q` (matches `provider_code`, `business_name`, `description`, `city`, `district`, `state`, `locality`, `category`)
- `category_id`, `state`, `city`, `district`
- `min_rating` (`0.0–5.0`), `verified_only` (`bool`), `availability` (`AVAILABLE | BUSY | ON_LEAVE`), `max_charge` (`float`)
- `latitude`, `longitude`, `radius_km` (Haversine distance filter)
- `sort_by`: `highest_rated` (default, Bayesian `weighted_score`), `lowest_charge`, `verified_first`, `nearest`
- `page` (`>=1`), `limit` (`1–100`)

**Phone Privacy Rule:** Unauthenticated requests receive masked phone numbers (`98XXX-XX001`, `phone_masked: true`); authenticated requests receive full numbers (`phone_masked: false`).

---

## 5. Ratings & Reviews (`/api/v1`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/providers/{provider_ref}/reviews` | Public | List active (non-deleted) reviews for a provider. |
| `POST` | `/providers/{provider_ref}/reviews` | `CITIZEN` | Submit a 1–5 star review (`comment` 3–500 chars, optional `tags`). Blocks self-reviews (`403`) & duplicate active reviews (`409`). |
| `GET` | `/reviews/me` | `CITIZEN` | List reviews written by the logged-in citizen. |
| `PATCH` | `/reviews/{review_id}` | `CITIZEN` (Owner) | Edit own review and recalculate provider ratings. |
| `DELETE` | `/reviews/{review_id}` | `CITIZEN` (Owner) / `ADMIN` | Soft-delete review (`is_deleted=True`) and recalculate ratings. |
| `PATCH` | `/reviews/{review_id}/reply` | `PROVIDER` (Owner) | Post or update a public `provider_reply` on a review for own profile. |
| `POST` | `/reviews/{review_id}/flag` | Authenticated | Flag a review (`is_flagged=True`) for admin moderation. |

---

## 6. Provider Dashboard (`/api/v1/provider`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/provider/dashboard` | `PROVIDER` | Returns `has_profile`, `profile_completion_percent`, `provider`, `total_reviews`, `avg_rating`. |
| `PATCH` | `/provider/availability` | `PROVIDER` | Update availability (`AVAILABLE`, `BUSY`, `ON_LEAVE`). |

---

## 7. Verification & KYC (`/api/v1/verification`, `/api/v1/admin/verifications`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/verification/requests` | `PROVIDER` | Submit JSON verification request (`UNVERIFIED` or `REJECTED`/`REVOKED` → `PENDING_VERIFICATION`). |
| `POST` | `/verification/upload` | `PROVIDER` | Submit verification request with multipart KYC files (`id_proof`, `address_proof`, `certificate`; `PDF/JPG/PNG`, max `5 MB` each). |
| `GET` | `/verification/my-request` | `PROVIDER` | Fetch the provider's latest verification request. |
| `GET` | `/admin/verifications` | `ADMIN` / `SUPER_ADMIN` | List verification requests (optional `?status=`) with 5-minute signed document URLs. |
| `GET` | `/admin/verifications/{req_id}/document/{doc_type}` | Signed URL (`?sig=`) | Stream private KYC file after validating 5-minute HMAC-signed JWT token. |
| `PATCH` | `/admin/verifications/{req_id}` | `ADMIN` / `SUPER_ADMIN` | Decide `VERIFIED` (sets 12-month expiry), `REJECTED` (remarks required), or `REVOKED` (remarks required). Logs to `audit_logs`. |

---

## 8. Admin & Super Admin (`/api/v1/admin`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/admin/dashboard` | `ADMIN` / `SUPER_ADMIN` | Platform KPIs & Recharts datasets (optional `district`, `category_id` filters). |
| `GET` | `/admin/providers` | `ADMIN` / `SUPER_ADMIN` | List all providers (including inactive) with `q`, `verification_status`, `city` filters. |
| `PATCH` | `/admin/providers/{id}/status` | `ADMIN` / `SUPER_ADMIN` | Directly update `verification_status` or `is_active` and write `AuditLog`. |
| `GET` | `/admin/reviews` | `ADMIN` / `SUPER_ADMIN` | List active reviews with `q` and `flagged_only` filters. |
| `DELETE` | `/admin/reviews/{id}` | `ADMIN` / `SUPER_ADMIN` | Soft-delete review, recalculate ratings, and write `AuditLog`. |
| `GET` | `/admin/audit-logs` | `ADMIN` / `SUPER_ADMIN` | View recent immutable audit log entries. |
| `POST` | `/admin/categories` | `ADMIN` / `SUPER_ADMIN` | Create a new service category. |
| `PATCH` | `/admin/categories/{id}` | `ADMIN` / `SUPER_ADMIN` | Update category metadata or active state. |
| `POST` | `/admin/verifications/expire-check` | `ADMIN` / `SUPER_ADMIN` | Expire verified badges past `verification_expires_at` and log `VERIFICATION_EXPIRED`. |

---

## 9. AI Assistant (`/api/v1/ai`)

All AI endpoints use local **Ollama (`qwen2.5:3b`)** with `format: "json"`, **Redis caching**, **per-IP rate limiting** (`30–40 req/min`), control-character sanitization, and deterministic heuristic fallbacks.

| Method | Endpoint | Auth / Rate Limit | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/ai/parse-search` | Public (`30/min`) | Parse natural-language query (`3–300` chars) into `{category_id, category_name, state, city, locality, max_charge, verified_only, keywords, source}`. |
| `GET` | `/ai/providers/{provider_id}/review-insights` | Public (`40/min`) | Return `"What Citizens Say"` summary, `key_strengths`, `recurring_feedback`, and exact `positive_pct`/`neutral_pct`/`negative_pct` for an active provider (`404` if missing/inactive; cache invalidated on review mutations). |
| `POST` | `/ai/triage` | Public (`30/min`) | Analyze issue (`3–400` chars) and return `{recommended_category_id, recommended_category_name, urgency, safety_tips, summary, disclaimer, source}`. |
