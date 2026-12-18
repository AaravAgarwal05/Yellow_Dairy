import os
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.db.init_db import init_db
from app.db.seed import seed_database
from app.models import (
    AuditLog,
    IndiaCity,
    IndiaState,
    MPDistrict,
    Review,
    ServiceCategory,
    ServiceProvider,
    User,
    VerificationRequest,
)


def migrate_or_seed(sqlite_path: str = "./yellow_diary.db") -> None:
    init_db()

    if settings.DATABASE_URL.startswith("sqlite"):
        print("DATABASE_URL is SQLite; skipping SQLite-to-PostgreSQL migration.")
        return

    pg_engine = create_engine(settings.DATABASE_URL, pool_pre_ping=True)
    PgSession = sessionmaker(bind=pg_engine)
    pg_db = PgSession()

    try:
        existing_providers = pg_db.query(ServiceProvider).count()
        if existing_providers > 0:
            print(f"PostgreSQL already has {existing_providers} providers; skipping migration.")
            return

        if not os.path.exists(sqlite_path):
            print(f"SQLite file '{sqlite_path}' not found; seeding PostgreSQL directly...")
            seed_database(pg_db)
            print("PostgreSQL seeded successfully.")
            return

        print(f"Migrating data from SQLite ({sqlite_path}) to PostgreSQL...")
        sq_engine = create_engine(f"sqlite:///{sqlite_path}")
        SqSession = sessionmaker(bind=sq_engine)
        sq_db = SqSession()

        models_in_order = [
            IndiaState,
            IndiaCity,
            MPDistrict,
            ServiceCategory,
            User,
            ServiceProvider,
            VerificationRequest,
            Review,
            AuditLog,
        ]

        try:
            for model in models_in_order:
                rows = sq_db.query(model).all()
                if not rows:
                    continue
                cols = [c.name for c in model.__table__.columns]
                objs = [model(**{c: getattr(r, c) for c in cols}) for r in rows]
                pg_db.add_all(objs)
                pg_db.flush()
                print(f"  Migrated {len(objs)} rows into {model.__tablename__}")

            # Reset PostgreSQL sequences to max(id)
            for model in models_in_order:
                tbl = model.__tablename__
                pg_db.execute(
                    text(
                        f"SELECT setval(pg_get_serial_sequence('{tbl}', 'id'), "
                        f"COALESCE((SELECT MAX(id) FROM {tbl}), 1), true)"
                    )
                )

            pg_db.commit()
            print("SQLite to PostgreSQL migration completed successfully!")
        finally:
            sq_db.close()
    finally:
        pg_db.close()


if __name__ == "__main__":
    migrate_or_seed()
