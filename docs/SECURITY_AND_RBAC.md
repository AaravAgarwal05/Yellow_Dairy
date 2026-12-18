# Security & Role-Based Access Control (RBAC)

## 1. Role Hierarchy & Permission Matrix

Yellow Diary enforces RBAC in the FastAPI backend (`app/api/deps.py`)—frontend route guards (`ProtectedRoute.tsx`) are strictly UX enhancements, never the security boundary.

| Capability | Guest | Citizen | Provider | Admin | Super Admin |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Search & View Directory / Map | Yes | Yes | Yes | Yes | Yes |
| View Full Provider Phone Number | No (Masked) | Yes | Yes | Yes | Yes |
| Submit & Edit Own Reviews | No | Yes | No | No | No |
| Flag Inappropriate Reviews | No | Yes | Yes | Yes | Yes |
| Create / Edit Own Provider Profile | No | No | Yes (Own) | No | No |
| Reply to Reviews on Own Profile | No | No | Yes (Own) | No | No |
| Upload KYC Docs / Request Verification | No | No | Yes (Own) | No | No |
| Approve / Reject / Revoke Badges | No | No | No | Yes | Yes |
| View Private KYC Docs (Signed URL) | No | No | No | Yes | Yes |
| Moderate / Soft-Delete Reviews | No | No | No | Yes | Yes |
| Manage Categories & View Audit Logs | No | No | No | Yes | Yes |

`SUPER_ADMIN` automatically inherits all `ADMIN` permissions via `require_roles()`.

---

## 2. Authentication & Token Lifecycle

1. **Password Hashing**: `bcrypt` with per-user random salt (`app/core/security.py`). Plain-text passwords are never stored or returned.
2. **Password Complexity**: Registration (`UserRegister`) enforces:
   - Minimum 8 characters
   - At least 1 uppercase letter, 1 lowercase letter, 1 digit, and 1 special character.
3. **JWT Tokens (HS256)**:
   - **Access Token**: Short-lived (`ACCESS_TOKEN_EXPIRE_MINUTES=120` in dev), `type: "access"`, contains `sub` (user ID) and `role`.
   - **Refresh Token**: 7-day token (`type: "refresh"`), rejected by `get_current_user` on normal API endpoints and accepted only at `POST /api/v1/auth/refresh`.
4. **Session Expiry Handling**: On `401 Unauthorized`, the Axios response interceptor clears `yd_token` / `yd_user` and dispatches `yd:unauthorized` to log the user out cleanly.

---

## 3. Privacy & Anti-Abuse Protections

- **Guest Phone Masking**: Unauthenticated requests to `/providers`, `/providers/search`, `/providers/bounds`, `/providers/map-hierarchy`, and `/providers/{ref}` receive masked phone strings (e.g., `98XXX-XX001`, `phone_masked: true`) and cannot initiate `tel:`/`wa.me` links without signing in.
- **Private KYC Storage & Signed URLs**:
  - Uploaded KYC files (`PDF`, `JPG`, `PNG`, max `5 MB`) are stored in `backend/private_kyc/` (gitignored, never statically mounted).
  - Admins receive 5-minute HMAC-signed JWT URLs (`/api/v1/admin/verifications/{id}/document/{doc_type}?sig=...`).
- **Verification Integrity**: Providers can never self-assign `VERIFIED`; `POST /api/v1/providers` always forces `UNVERIFIED`, and `PATCH /api/v1/providers/{id}` validates `provider.user_id == current_user.id`.
- **Audit Trail**: Every verification approval, rejection, revocation, expiry, status change, category creation, and review deletion writes an entry to `audit_logs`.
- **AI Endpoint Hardening & Rate Limiting**:
  - Per-IP Redis-backed rate limiting (`app/core/rate_limit.py`, with bounded in-memory fallback): `30 req/min` on `/ai/parse-search` and `/ai/triage`, `40 req/min` on `/ai/providers/{provider_id}/review-insights`.
  - Control-character sanitization (`_sanitize_user_text`) and strict Pydantic length bounds on all user inputs.
  - Untrusted-data prompt isolation: user/review text is passed strictly as data, and LLM JSON outputs are validated against active `ServiceCategory` DB rows and `LOW`/`MEDIUM`/`HIGH` enums.
