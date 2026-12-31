from datetime import datetime, timezone
import re
import secrets
from zoneinfo import ZoneInfo
from flask import Blueprint, current_app, g, jsonify, request
from models import BlackoutDate, Booking, Vehicle, VehicleCategory, db
from services.audit_service import record_audit
from services.auth_service import get_optional_customer, require_admin, require_customer, require_roles
from services.availability_service import (
    acquire_booking_write_lock,
    effective_end_date,
    find_available_vehicle_in_category,
    find_conflicts_for_vehicle,
)
from services.pricing_service import calculate_fare_breakdown, get_pricing_settings, resolve_rate_per_km
from services.rate_limiter import track_rate_limiter

bookings_bp = Blueprint("bookings", __name__, url_prefix="/api/bookings")

VALID_STATUSES = {"Pending", "Confirmed", "Declined", "Cancelled"}
STATUS_NORMALIZE = {
    "pending": "Pending",
    "confirmed": "Confirmed",
    "declined": "Declined",
    "rejected": "Declined",
    "cancelled": "Cancelled",
    "completed": "Confirmed",
}
INDIAN_MOBILE_RE = re.compile(r"^[6-9]\d{9}$")
ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def _normalize_status(raw: str | None) -> str | None:
    if not raw:
        return None
    return STATUS_NORMALIZE.get(str(raw).strip().lower())


def _normalize_indian_mobile(raw: str) -> str:
    digits = re.sub(r"\D", "", str(raw or ""))
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    elif len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    return digits


def _generate_opaque_reference() -> str:
    """Opaque non-sequential tracking reference (unguessable)."""
    for _ in range(10):
        token = secrets.token_hex(5).upper()
        ref = f"LT-{token}"
        if not Booking.query.filter_by(booking_reference=ref).first():
            return ref
    return f"LT-{secrets.token_hex(8).upper()}"


def _today_ist() -> str:
    return datetime.now(ZoneInfo(current_app.config["BUSINESS_TZ"])).strftime("%Y-%m-%d")


@bookings_bp.route("", methods=["POST"])
def create_booking():
    data = request.get_json(silent=True) or {}
    customer = get_optional_customer()

    # Idempotency check (safe retries without duplicate records)
    idem_key = (
        request.headers.get("Idempotency-Key")
        or str(data.get("idempotency_key", "")).strip()
        or None
    )
    if idem_key:
        existing = Booking.query.filter_by(idempotency_key=idem_key).first()
        if existing:
            return jsonify({
                "success": True,
                "message": "Duplicate retry detected; returning your existing enquiry.",
                "idempotent_replay": True,
                "booking": existing.to_dict(),
            }), 200

    customer_name = str(data.get("customer_name", "")).strip()
    customer_phone = _normalize_indian_mobile(data.get("customer_phone", ""))
    customer_email = str(data.get("customer_email", "")).strip().lower()
    pickup_location = str(data.get("pickup_location", "")).strip()
    destination = str(data.get("destination", "")).strip()
    travel_date = str(data.get("travel_date", "")).strip()
    return_date = str(data.get("return_date", "")).strip() or None
    pickup_time = str(data.get("pickup_time", "")).strip() or None
    trip_type = (
        "round_trip"
        if str(data.get("trip_type", "round_trip")).lower().replace("-", "_") == "round_trip"
        else "one_way"
    )
    requirements = str(data.get("requirements", "")).strip()

    if len(customer_name) < 2:
        return jsonify({"success": False, "error": "Please enter the customer name."}), 400
    if not INDIAN_MOBILE_RE.match(customer_phone):
        return jsonify({
            "success": False,
            "error": "Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.",
        }), 400
    if not pickup_location or not destination:
        return jsonify({"success": False, "error": "Pickup location and destination are required."}), 400
    if pickup_location.lower() == destination.lower():
        return jsonify({
            "success": False,
            "error": "Pickup location and destination must be different.",
        }), 400

    if not ISO_DATE_RE.match(travel_date):
        return jsonify({"success": False, "error": "Please select a valid travel date (YYYY-MM-DD)."}), 400
    today_ist = _today_ist()
    if travel_date < today_ist:
        return jsonify({
            "success": False,
            "error": f"Departure date cannot be in the past (India local date: {today_ist}).",
        }), 400
    if return_date:
        if not ISO_DATE_RE.match(return_date):
            return jsonify({"success": False, "error": "Return date must be YYYY-MM-DD."}), 400
        if return_date < travel_date:
            return jsonify({
                "success": False,
                "error": "Return date cannot be earlier than departure date.",
            }), 400

    # Resolve category STRICTLY by stable ID (never by display text!)
    category_id = str(data.get("category_id") or "").strip() or None
    vehicle_id = data.get("vehicle_id")
    vehicle = None
    category = None

    if vehicle_id not in (None, "", "null"):
        try:
            vehicle = Vehicle.query.get(int(vehicle_id))
        except (TypeError, ValueError):
            vehicle = None
        if vehicle and not category_id:
            category_id = vehicle.category_id

    if category_id:
        category = VehicleCategory.query.get(category_id)
        if not category or not category.is_active:
            return jsonify({
                "success": False,
                "error": f"Selected vehicle category '{category_id}' is not available.",
            }), 400
    elif vehicle:
        category = vehicle.category
    else:
        return jsonify({
            "success": False,
            "error": "Please select a valid vehicle category (e.g., van12, tempo17, mini21).",
        }), 400

    # Enforce passenger capacity strictly
    try:
        passengers = int(data.get("passengers", 1))
        if passengers < 1:
            raise ValueError()
    except (TypeError, ValueError):
        return jsonify({"success": False, "error": "Passengers must be a positive integer."}), 400

    max_seats = category.seating_capacity if category else (vehicle.seating_capacity if vehicle else 21)
    if passengers > max_seats:
        return jsonify({
            "success": False,
            "error": (
                f"Passenger count ({passengers}) exceeds the {max_seats}-seat capacity "
                f"of {category.name_en if category else vehicle.vehicle_type}."
            ),
        }), 400

    # Distance & server-side fare snapshot
    raw_outbound = data.get("one_way_distance_km")
    raw_return = data.get("return_km")
    raw_manual = data.get("manual_distance_km")
    distance_source = str(data.get("distance_source") or "none").strip()
    is_verified = bool(data.get("is_distance_verified", False))
    duration_text = str(data.get("duration_text", "")).strip() or None

    outbound_km = None
    return_km = None
    if raw_manual not in (None, "", "null"):
        try:
            outbound_km = float(raw_manual)
            if outbound_km <= 0:
                raise ValueError()
            distance_source = "manual_unverified"
            is_verified = False
        except (TypeError, ValueError):
            return jsonify({"success": False, "error": "Manual distance must be a positive number."}), 400
    elif raw_outbound not in (None, "", "null"):
        try:
            outbound_km = float(raw_outbound)
            if outbound_km <= 0:
                raise ValueError()
            if distance_source not in ("google_maps_routes", "osrm_road_routing"):
                distance_source = "manual_unverified"
                is_verified = False
        except (TypeError, ValueError):
            outbound_km = None

    if raw_return not in (None, "", "null"):
        try:
            parsed_ret = float(raw_return)
            return_km = parsed_ret if parsed_ret > 0 else None
        except (TypeError, ValueError):
            return_km = None

    settings = get_pricing_settings()
    rate_per_km = resolve_rate_per_km(category=category, vehicle=vehicle)
    total_distance_km = None
    estimated_fare = None
    return_leg_method = None
    driver_allowance = float(settings.driver_allowance or 0.0) if settings.driver_allowance_configured else 0.0
    other_charges = float(settings.other_charges or 0.0)

    if outbound_km is not None:
        breakdown = calculate_fare_breakdown(
            outbound_km=outbound_km,
            trip_type=trip_type,
            category=category,
            vehicle=vehicle,
            return_km=return_km,
            distance_source=distance_source,
            is_distance_verified=is_verified,
        )
        total_distance_km = breakdown["total_distance_km"]
        return_km = breakdown["return_km"]
        return_leg_method = breakdown["return_leg_method"]
        rate_per_km = breakdown["rate_per_km"]
        estimated_fare = breakdown["estimated_fare"]
        driver_allowance = breakdown["driver_allowance"]
        other_charges = breakdown["other_charges"]

    booking = Booking(
        booking_reference=_generate_opaque_reference(),
        idempotency_key=idem_key,
        customer_id=customer.id if customer else None,
        customer_name=customer_name,
        customer_phone=customer_phone,
        customer_email=customer_email or (customer.email if customer else None),
        category_id=category.id if category else None,
        vehicle_id=vehicle.id if vehicle else None,
        vehicle_type=category.name_en if category else vehicle.vehicle_type,
        pickup_location=pickup_location,
        destination=destination,
        travel_date=travel_date,
        return_date=return_date,
        pickup_time=pickup_time,
        passengers=passengers,
        trip_type=trip_type,
        distance_km=total_distance_km,
        outbound_km=outbound_km,
        return_km=return_km,
        return_leg_method=return_leg_method,
        distance_source=distance_source if outbound_km is not None else "none",
        is_distance_verified=is_verified if outbound_km is not None else False,
        duration_text=duration_text,
        rate_per_km=rate_per_km,
        estimated_fare=estimated_fare,
        quoted_rate_per_km=rate_per_km if estimated_fare is not None else None,
        quoted_distance_km=total_distance_km,
        quoted_estimated_fare=estimated_fare,
        driver_allowance=driver_allowance,
        other_charges=other_charges,
        final_fare=None,
        requirements=requirements,
        booking_status="Pending",
    )
    db.session.add(booking)
    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Enquiry submitted (Pending). Confirmation is separate and will be done by our operator.",
        "booking": booking.to_dict(),
    }), 201


@bookings_bp.route("/track/<string:reference>", methods=["GET"])
def track_booking(reference: str):
    """Rate-limited opaque status-only lookup. Never returns customer PII."""
    client_ip = request.remote_addr or "unknown"
    if not track_rate_limiter.allow(
        client_ip,
        current_app.config["TRACK_RATE_LIMIT"],
        current_app.config["TRACK_RATE_WINDOW_SEC"],
    ):
        return jsonify({
            "success": False,
            "error": "Too many tracking lookup attempts. Please wait a minute and try again.",
        }), 429

    booking = Booking.query.filter_by(booking_reference=reference.strip().upper()).first()
    if not booking:
        return jsonify({"success": False, "error": "No booking found with that reference."}), 404
    return jsonify({"success": True, "booking": booking.to_public_status()})


@bookings_bp.route("/my-bookings", methods=["GET"])
@require_customer
def my_bookings():
    user = g.current_user
    bookings = (
        Booking.query.filter_by(customer_id=user.id)
        .order_by(Booking.created_at.desc())
        .all()
    )
    return jsonify({"success": True, "bookings": [b.to_dict() for b in bookings]})


@bookings_bp.route("/<int:booking_id>/request-cancellation", methods=["POST"])
@require_customer
def request_cancellation(booking_id: int):
    booking = Booking.query.get(booking_id)
    if not booking:
        return jsonify({"success": False, "error": "Booking not found."}), 404
    if booking.customer_id != g.current_user.id:
        return jsonify({"success": False, "error": "Forbidden: you can only request cancellation for your own bookings."}), 403
    if booking.booking_status in ("Cancelled", "Declined"):
        return jsonify({"success": False, "error": f"Booking is already {booking.booking_status}."}), 400

    data = request.get_json(silent=True) or {}
    booking.cancellation_requested = True
    booking.cancellation_reason = str(data.get("reason", "Customer requested cancellation")).strip()[:255]
    booking.cancellation_requested_at = datetime.now(timezone.utc)
    db.session.commit()
    return jsonify({
        "success": True,
        "message": "Cancellation request submitted. Operator will review and update your status.",
        "booking": booking.to_dict(),
    })


@bookings_bp.route("", methods=["GET"])
@require_admin
def list_all_bookings():
    raw_status = request.args.get("status", "").strip()
    search = request.args.get("q", "").strip()
    date_from = request.args.get("date_from", "").strip()
    date_to = request.args.get("date_to", "").strip()

    query = Booking.query
    if raw_status and raw_status.lower() != "all":
        norm = _normalize_status(raw_status)
        if norm:
            query = query.filter(Booking.booking_status == norm)
    if date_from:
        query = query.filter(Booking.travel_date >= date_from)
    if date_to:
        query = query.filter(Booking.travel_date <= date_to)
    if search:
        like = f"%{search}%"
        query = query.filter(
            (Booking.booking_reference.ilike(like))
            | (Booking.customer_name.ilike(like))
            | (Booking.customer_phone.ilike(like))
            | (Booking.pickup_location.ilike(like))
            | (Booking.destination.ilike(like))
        )

    bookings = query.order_by(Booking.created_at.desc()).all()
    return jsonify({"success": True, "bookings": [b.to_dict() for b in bookings]})


@bookings_bp.route("/<int:booking_id>", methods=["PUT", "PATCH"])
@require_roles("owner", "dispatcher")
def update_booking(booking_id: int):
    """
    Operator update with:
    - Transactional overlap prevention for physical vehicle confirmations
    - Explicit approval & reason required before altering a snapshotted quoted fare
    - Full audit logging
    """
    data = request.get_json(silent=True) or {}

    try:
        acquire_booking_write_lock()

        booking = Booking.query.get(booking_id)
        if not booking:
            db.session.rollback()
            return jsonify({"success": False, "error": "Booking not found."}), 404

        old_status = booking.booking_status
        new_status = _normalize_status(data.get("booking_status")) if "booking_status" in data else old_status
        if "booking_status" in data and new_status not in VALID_STATUSES:
            db.session.rollback()
            return jsonify({
                "success": False,
                "error": f"Invalid status. Allowed: {', '.join(sorted(VALID_STATUSES))}",
            }), 400

        # Assign physical vehicle if specified
        target_vehicle_id = booking.vehicle_id
        if "vehicle_id" in data and data["vehicle_id"] not in (None, "", "null"):
            try:
                target_vehicle_id = int(data["vehicle_id"])
            except (TypeError, ValueError):
                db.session.rollback()
                return jsonify({"success": False, "error": "Invalid vehicle ID."}), 400

        # Transactional availability check when confirming
        if new_status == "Confirmed":
            end_date = effective_end_date(booking.travel_date, booking.return_date)
            if target_vehicle_id:
                vehicle = Vehicle.query.get(target_vehicle_id)
                if not vehicle or not vehicle.is_active:
                    db.session.rollback()
                    return jsonify({"success": False, "error": "Assigned physical vehicle is not active."}), 400
                b_conflict, blk_conflict = find_conflicts_for_vehicle(
                    vehicle.id, booking.travel_date, end_date, exclude_booking_id=booking.id
                )
                if b_conflict:
                    db.session.rollback()
                    return jsonify({
                        "success": False,
                        "error": (
                            f"Schedule conflict: {vehicle.vehicle_name} is already Confirmed for "
                            f"{b_conflict.booking_reference} ({b_conflict.travel_date} to "
                            f"{effective_end_date(b_conflict.travel_date, b_conflict.return_date)})."
                        ),
                    }), 409
                if blk_conflict:
                    db.session.rollback()
                    return jsonify({
                        "success": False,
                        "error": f"Blackout conflict: {vehicle.vehicle_name} is blocked ({blk_conflict.reason or 'Maintenance'}).",
                    }), 409
                booking.vehicle_id = vehicle.id
            else:
                if not booking.category_id:
                    db.session.rollback()
                    return jsonify({"success": False, "error": "Please assign a physical vehicle before confirming."}), 400
                avail = find_available_vehicle_in_category(booking.category_id, booking.travel_date, end_date)
                if not avail:
                    db.session.rollback()
                    return jsonify({
                        "success": False,
                        "error": f"No available physical vehicle in category '{booking.category_id}' for {booking.travel_date} to {end_date}.",
                    }), 409
                booking.vehicle_id = avail.id

        # Require explicit approval before modifying a snapshotted quoted fare
        if "final_fare" in data and data["final_fare"] not in (None, ""):
            try:
                new_fare = round(float(data["final_fare"]), 2)
                if new_fare < 0:
                    raise ValueError()
            except (TypeError, ValueError):
                db.session.rollback()
                return jsonify({"success": False, "error": "Final fare must be a valid non-negative number."}), 400

            baseline = booking.quoted_estimated_fare
            if baseline is not None and abs(new_fare - float(baseline)) > 0.01:
                approved = bool(data.get("price_approved", False))
                reason = str(data.get("price_change_reason", "")).strip()
                if not approved or len(reason) < 3:
                    db.session.rollback()
                    return jsonify({
                        "success": False,
                        "error": (
                            f"Price change approval required: changing fare from snapshot ₹{baseline:,.2f} "
                            f"to ₹{new_fare:,.2f} requires price_approved=true and a price_change_reason."
                        ),
                    }), 400
                booking.price_change_reason = reason
                booking.price_approved_by = g.current_admin.username
                booking.price_approved_at = datetime.now(timezone.utc)
            booking.final_fare = new_fare

        if "driver_allowance" in data and data["driver_allowance"] not in (None, ""):
            booking.driver_allowance = max(0.0, float(data["driver_allowance"]))
        if "other_charges" in data and data["other_charges"] not in (None, ""):
            booking.other_charges = max(0.0, float(data["other_charges"]))
        if "admin_notes" in data:
            booking.admin_notes = str(data["admin_notes"]).strip()

        booking.booking_status = new_status
        if new_status == "Cancelled":
            booking.cancellation_requested = False

        db.session.commit()
    except Exception:
        db.session.rollback()
        raise

    record_audit(
        g.current_admin,
        "UPDATE_BOOKING",
        "booking",
        booking.booking_reference,
        f"Updated {booking.booking_reference}: {old_status} → {booking.booking_status}",
        {"final_fare": booking.final_fare, "vehicle_id": booking.vehicle_id},
    )
    return jsonify({"success": True, "booking": booking.to_dict()})
