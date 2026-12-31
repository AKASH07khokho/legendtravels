from sqlalchemy import text
from models import BlackoutDate, Booking, Vehicle, db


def _dates_overlap(start_a: str, end_a: str, start_b: str, end_b: str) -> bool:
    """Inclusive ISO date (YYYY-MM-DD) overlap check."""
    return start_a <= end_b and start_b <= end_a


def effective_end_date(start_date: str, end_date: str | None) -> str:
    return end_date if end_date and end_date >= start_date else start_date


def acquire_booking_write_lock():
    """
    Serialize confirmation checks inside the current DB transaction so two
    concurrent overlapping confirmations CANNOT both succeed.
    - SQLite: BEGIN IMMEDIATE acquires a RESERVED write lock.
    - PostgreSQL: pg_advisory_xact_lock serializes overlapping confirmation checks cleanly.
    """
    dialect = db.engine.dialect.name
    if dialect == "sqlite":
        db.session.execute(text("BEGIN IMMEDIATE"))
    elif dialect == "postgresql":
        db.session.execute(text("SELECT pg_advisory_xact_lock(73912026)"))


def find_conflicts_for_vehicle(
    vehicle_id: int,
    start_date: str,
    end_date: str,
    exclude_booking_id: int | None = None,
) -> tuple[Booking | None, BlackoutDate | None]:
    """Return (conflicting_confirmed_booking, conflicting_blackout) for a physical vehicle."""
    q = Booking.query.filter(
        Booking.vehicle_id == vehicle_id,
        Booking.booking_status == "Confirmed",
    )
    if exclude_booking_id is not None:
        q = q.filter(Booking.id != exclude_booking_id)

    for b in q.all():
        b_end = effective_end_date(b.travel_date, b.return_date)
        if _dates_overlap(start_date, end_date, b.travel_date, b_end):
            return b, None

    blackouts = BlackoutDate.query.filter_by(vehicle_id=vehicle_id).all()
    for blk in blackouts:
        if _dates_overlap(start_date, end_date, blk.start_date, blk.end_date):
            return None, blk

    return None, None


def find_available_vehicle_in_category(category_id: str, start_date: str, end_date: str) -> Vehicle | None:
    """Find an active, non-maintenance physical vehicle in category_id with zero conflicts."""
    candidates = (
        Vehicle.query.filter(
            Vehicle.category_id == category_id,
            Vehicle.is_active.is_(True),
            Vehicle.availability != "Maintenance",
        )
        .order_by(Vehicle.id.asc())
        .all()
    )
    for v in candidates:
        b_conflict, blk_conflict = find_conflicts_for_vehicle(v.id, start_date, end_date)
        if not b_conflict and not blk_conflict:
            return v
    return None
