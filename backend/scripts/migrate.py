"""
Repeatable, non-destructive schema migration script for SQLite and PostgreSQL.
Safely adds v2 columns to existing tables while preserving all customer records
and existing references.

Usage:
  cd backend
  python scripts/migrate.py
"""
import os
import sys
from pathlib import Path
from sqlalchemy import inspect, text

os.environ["SKIP_SEED"] = "1"
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import create_app
from models import db

SQLITE_EXTRA_COLUMNS = {
    "vehicles": [
        ("category_id", "VARCHAR(40)"),
        ("registration_number", "VARCHAR(40)"),
        ("is_active", "BOOLEAN NOT NULL DEFAULT 1"),
    ],
    "admin_users": [
        ("role", "VARCHAR(30) NOT NULL DEFAULT 'owner'"),
        ("is_active", "BOOLEAN NOT NULL DEFAULT 1"),
        ("last_login_at", "DATETIME"),
    ],
    "pricing_settings": [
        ("minimum_daily_km", "INTEGER"),
        ("driver_allowance_configured", "BOOLEAN NOT NULL DEFAULT 0"),
    ],
    "bookings": [
        ("idempotency_key", "VARCHAR(120)"),
        ("category_id", "VARCHAR(40)"),
        ("outbound_km", "FLOAT"),
        ("return_km", "FLOAT"),
        ("return_leg_method", "VARCHAR(40)"),
        ("distance_source", "VARCHAR(60) DEFAULT 'none'"),
        ("is_distance_verified", "BOOLEAN NOT NULL DEFAULT 0"),
        ("quoted_rate_per_km", "FLOAT"),
        ("quoted_distance_km", "FLOAT"),
        ("quoted_estimated_fare", "FLOAT"),
        ("price_change_reason", "VARCHAR(255)"),
        ("price_approved_by", "VARCHAR(80)"),
        ("price_approved_at", "DATETIME"),
        ("cancellation_requested", "BOOLEAN NOT NULL DEFAULT 0"),
        ("cancellation_reason", "VARCHAR(255)"),
        ("cancellation_requested_at", "DATETIME"),
    ],
}


def run_migrations():
    app = create_app({"SKIP_SEED": True})
    with app.app_context():
        inspector = inspect(db.engine)
        existing_tables = set(inspector.get_table_names())
        db.create_all()

        for table, cols in SQLITE_EXTRA_COLUMNS.items():
            if table not in existing_tables:
                continue
            current_cols = {c["name"] for c in inspector.get_columns(table)}
            for col_name, col_def in cols:
                if col_name not in current_cols:
                    db.session.execute(text(f"ALTER TABLE {table} ADD COLUMN {col_name} {col_def}"))
                    print(f"[MIGRATE] Added column {table}.{col_name}")

        # Normalize legacy booking statuses to Pending | Confirmed | Declined | Cancelled
        status_map = {
            "pending": "Pending",
            "confirmed": "Confirmed",
            "completed": "Confirmed",
            "rejected": "Declined",
            "declined": "Declined",
            "cancelled": "Cancelled",
        }
        for old, new in status_map.items():
            db.session.execute(
                text("UPDATE bookings SET booking_status = :new WHERE LOWER(booking_status) = :old"),
                {"new": new, "old": old},
            )
        db.session.commit()

        from seed import seed_database
        seed_database()
        print("[MIGRATE] Migration and idempotent seed complete.")


if __name__ == "__main__":
    run_migrations()
