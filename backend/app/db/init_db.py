from sqlalchemy import inspect, text
from app.core.config import settings
from app.db.session import Base, engine
import app.models  # noqa: F401


def _ensure_column(table: str, column: str, ddl: str) -> None:
    insp = inspect(engine)
    if table not in insp.get_table_names():
        return
    existing = {col["name"] for col in insp.get_columns(table)}
    if column not in existing:
        with engine.begin() as conn:
            conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {column} {ddl}"))


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
    ts_type = "DATETIME" if settings.DATABASE_URL.startswith("sqlite") else "TIMESTAMP WITH TIME ZONE"
    _ensure_column("service_providers", "provider_code", "VARCHAR(32)")
    _ensure_column("service_providers", "state", "VARCHAR(50) NOT NULL DEFAULT 'MP'")
    with engine.begin() as conn:
        conn.execute(
            text(
                "CREATE UNIQUE INDEX IF NOT EXISTS ix_service_providers_provider_code "
                "ON service_providers (provider_code)"
            )
        )
        conn.execute(
            text(
                "CREATE INDEX IF NOT EXISTS idx_provider_fast_search "
                "ON service_providers (category_id, city, district, verification_status, is_active)"
            )
        )
    _ensure_column("service_providers", "verified_at", ts_type)
    _ensure_column("service_providers", "verification_expires_at", ts_type)
    _ensure_column("reviews", "tags", "VARCHAR(255)")
    _ensure_column("reviews", "provider_reply", "TEXT")
    _ensure_column("reviews", "replied_at", ts_type)
    _ensure_column("verification_requests", "id_proof_type", "VARCHAR(50)")
    _ensure_column("verification_requests", "id_proof_path", "VARCHAR(500)")
    _ensure_column("verification_requests", "address_proof_path", "VARCHAR(500)")
    _ensure_column("verification_requests", "certificate_path", "VARCHAR(500)")


if __name__ == "__main__":
    init_db()
    print("Database tables created/updated successfully.")
