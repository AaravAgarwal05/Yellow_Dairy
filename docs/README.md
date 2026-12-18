# Yellow Diary — Engineering Documentation

Welcome to the **Yellow Diary** technical documentation. This directory provides A-to-Z architecture, database, API, security, geospatial, and operational documentation for engineers, reviewers, and contributors.

---

## Documentation Index

| Document | Scope & Audience |
| :--- | :--- |
| **[ARCHITECTURE.md](./ARCHITECTURE.md)** | End-to-end system architecture, Mermaid component & sequence diagrams, frontend/backend layering, and business logic flows. |
| **[DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)** | Entity-Relationship Diagram (ERD), SQLAlchemy 2.0 table specifications, indexes, `provider_code` ID format, and seeding architecture. |
| **[API_REFERENCE.md](./API_REFERENCE.md)** | Complete REST API specification (`/api/v1`) with request/response payloads, query parameters, RBAC rules, and status codes. |
| **[SECURITY_AND_RBAC.md](./SECURITY_AND_RBAC.md)** | JWT access/refresh flow, role permission matrix, guest phone masking, private KYC storage with 5-minute signed URLs, and audit logging. |
| **[GEOSPATIAL_AND_MAPS.md](./GEOSPATIAL_AND_MAPS.md)** | 3-tier map hierarchy (India → State → City), Haversine distance & ETA, bounding-box search, marker clustering, and GPS onboarding. |
| **[TESTING_AND_OPERATIONS.md](./TESTING_AND_OPERATIONS.md)** | Local setup, environment variables, database seeding, Pytest backend suite, Vite build, and Playwright E2E browser tests. |

---

## Quick System Summary

- **Application Name**: Yellow Diary (*Find Trusted Local Services Near You.*)
- **Coverage**: All 36 Indian States/UTs, 94 major cities, 55 MP districts, and 10 core service categories.
- **Architecture**: Modular Monolith — React 18 + TypeScript + Vite + Framer Motion SPA communicating via REST/JSON with a FastAPI + SQLAlchemy 2.0 backend (PostgreSQL 16 in Docker / SQLite locally), Redis 7 caching/rate-limiting, and local Ollama (`qwen2.5:3b`) AI inference.
- **Interactive API Docs**: Available at `http://localhost:8000/docs` (Swagger UI) and `http://localhost:8000/redoc` when the backend is running.
