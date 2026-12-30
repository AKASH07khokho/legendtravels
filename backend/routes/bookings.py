from datetime import datetime, timedelta, timezone
import random
import re
import string
from flask import Blueprint, g, jsonify, request
from models import Booking, Vehicle, db
from services.auth_service import get_optional_customer, require_admin, require_customer
from services.pricing_service import calculate_fare_breakdown, get_pricing_settings, resolve_rate_per_km

bookings_bp = Blueprint("bookings", __name__, url_prefix="/api/bookings")

VALID_STATUSES = {"pending", "confirmed", "completed", "rejected", "cancelled"}


def _generate_reference() -> str:
    date_part = datetime.now(timezone.utc).strftime("%Y%m%d")
    for _ in range(10):
        rand_part = "".join(random.choices(string.ascii_uppercase + string.digits, k=4))
        ref = f"LT-{date_part}-{rand_part}"
        if not Booking.query.filter_by(booking_reference=ref).first():
            return ref
    return f"LT-{date_part}-{random.randint(10000, 99999)}"


@bookings_bp.route("", methods=["POST"])
def create_booking():
    data = request.get_json(silent=True) or {}
    customer = get_optional_customer()

    customer_name = str(data.get("customer_name", "")).strip()
    customer_phone = re.sub(r"[^\d+]", "", str(data.get("customer_phone", "")).strip())
    customer_email = str(data.get("customer_email", "")).strip().lower()
    pickup_location = str(data.get("pickup_location", "")).strip()
    destination = str(data.get("destination", "")).strip()
    travel_date = str(data.get("travel_date", "")).strip()
    return_date = str(data.get("return_date", "")).strip() or None
    pickup_time = str(data.get("pickup_time", "")).strip() or None
    trip_type = "round_trip" if str(data.get("trip_type", "round_trip")).lower().replace("-", "_") == "round_trip" else "one_way"
    requirements = str(data.get("requirements", "")).strip()

    if len(customer_name) < 2:
        return jsonify({"success": False, "error": "Please enter the customer name."}), 400
    if len(customer_phone) < 10:
        return jsonify({"success": False, "error": "Please enter a valid 10-digit mobile number."}), 400
    if not pickup_location or not destination:
        return jsonify({"success": False, "error": "Pickup location and destination are required."}), 400
    if not travel_date:
        return jsonify({"success": False, "error": "Please select the journey start date."}), 400

    try:
        passengers = int(data.get("passengers", 1))
        if passengers < 1 or passengers > 200:
            raise ValueError()
    except (TypeError, ValueError):
        return jsonify({"success": False, "error": "Passengers must be a valid positive number."}), 400

    vehicle_id = data.get("vehicle_id")
    vehicle = None
    if vehicle_id not in (None, "", "null"):
        try:
            vehicle = Vehicle.query.get(int(vehicle_id))
        except (TypeError, ValueError):
            vehicle = None

    vehicle_type = str(data.get("vehicle_type", "")).strip()
    if not vehicle_type and vehicle:
        vehicle_type = vehicle.vehicle_type
    if not vehicle_type:
        return jsonify({"success": False, "error": "Please select a vehicle type."}), 400

    # Prevent duplicate submissions within the last 60 seconds
    cutoff = datetime.now(timezone.utc) - timedelta(seconds=60)
    duplicate = (
        Booking.query.filter(
            Booking.customer_phone == customer_phone,
            Booking.pickup_location == pickup_location,
            Booking.destination == destination,
            Booking.travel_date == travel_date,
            Booking.vehicle_type == vehicle_type,
            Booking.created_at >= cutoff,
        )
        .order_by(Booking.created_at.desc())
        .first()
    )
    if duplicate:
        return jsonify({
            "success": False,
            "error": (
                f"A similar booking enquiry was just submitted (Ref: {duplicate.booking_reference}). "
                "Please wait a moment before submitting again."
            ),
            "existing_reference": duplicate.booking_reference,
        }), 409

    # Calculate pricing strictly server-side when distance is supplied
    raw_distance = data.get("one_way_distance_km") or data.get("distance_km")
    duration_text = str(data.get("duration_text", "")).strip() or None
    settings = get_pricing_settings()
    rate_per_km = resolve_rate_per_km(vehicle)
    distance_km = None
    estimated_fare = None
    driver_allowance = float(settings.driver_allowance or 0.0)
    other_charges = float(settings.other_charges or 0.0)

    if raw_distance not in (None, "", "null"):
        try:
            parsed_km = float(raw_distance)
            if parsed_km > 0:
                if data.get("one_way_distance_km") not in (None, "", "null"):
                    breakdown = calculate_fare_breakdown(parsed_km, trip_type=trip_type, vehicle=vehicle)
                    distance_km = breakdown["total_distance_km"]
                    estimated_fare = breakdown["estimated_fare"]
                    driver_allowance = breakdown["driver_allowance"]
                    other_charges = breakdown["other_charges"]
                    rate_per_km = breakdown["rate_per_km"]
                else:
                    distance_km = round(parsed_km, 2)
                    estimated_fare = round(distance_km * rate_per_km, 2)
        except (TypeError, ValueError):
            distance_km = None

    booking = Booking(
        booking_reference=_generate_reference(),
        customer_id=customer.id if customer else None,
        customer_name=customer_name,
        customer_phone=customer_phone,
        customer_email=customer_email or (customer.email if customer else None),
        vehicle_id=vehicle.id if vehicle else None,
        vehicle_type=vehicle_type,
        pickup_location=pickup_location,
        destination=destination,
        travel_date=travel_date,
        return_date=return_date,
        pickup_time=pickup_time,
        passengers=passengers,
        trip_type=trip_type,
        distance_km=distance_km,
        duration_text=duration_text,
        rate_per_km=rate_per_km,
        estimated_fare=estimated_fare,
        driver_allowance=driver_allowance,
        other_charges=other_charges,
        final_fare=None,
        requirements=requirements,
        booking_status="pending",
    )
    db.session.add(booking)
    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Booking enquiry submitted successfully! Our team will confirm availability shortly.",
        "booking": booking.to_dict(),
    }), 201


@bookings_bp.route("/track/<string:reference>", methods=["GET"])
def track_booking(reference: str):
    booking = Booking.query.filter_by(booking_reference=reference.strip().upper()).first()
    if not booking:
        return jsonify({"success": False, "error": "No booking found with that reference number."}), 404
    # Return limited non-sensitive tracking view
    data = booking.to_dict()
    phone = data.get("customer_phone") or ""
    if len(phone) >= 4:
        data["customer_phone"] = "XXXXXX" + phone[-4:]
    data["customer_email"] = None
    return jsonify({"success": True, "booking": data})


@bookings_bp.route("/my-bookings", methods=["GET"])
@require_customer
def my_bookings():
    user = g.current_user
    bookings = (
        Booking.query.filter(
            (Booking.customer_id == user.id) | (Booking.customer_phone == user.phone)
        )
        .order_by(Booking.created_at.desc())
        .all()
    )
    return jsonify({"success": True, "bookings": [b.to_dict() for b in bookings]})


@bookings_bp.route("", methods=["GET"])
@require_admin
def list_all_bookings():
    status = request.args.get("status", "").strip().lower()
    search = request.args.get("q", "").strip()
    date_from = request.args.get("date_from", "").strip()
    date_to = request.args.get("date_to", "").strip()

    query = Booking.query
    if status and status != "all":
        query = query.filter(Booking.booking_status == status)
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
@require_admin
def update_booking(booking_id: int):
    booking = Booking.query.get(booking_id)
    if not booking:
        return jsonify({"success": False, "error": "Booking not found."}), 404

    data = request.get_json(silent=True) or {}
    if "booking_status" in data:
        new_status = str(data["booking_status"]).strip().lower()
        if new_status not in VALID_STATUSES:
            return jsonify({"success": False, "error": f"Invalid status. Allowed: {', '.join(sorted(VALID_STATUSES))}"}), 400
        booking.booking_status = new_status

    if "final_fare" in data:
        val = data["final_fare"]
        if val in (None, ""):
            booking.final_fare = None
        else:
            try:
                fare = float(val)
                if fare < 0:
                    raise ValueError()
                booking.final_fare = fare
            except (TypeError, ValueError):
                return jsonify({"success": False, "error": "Final fare must be a valid non-negative number."}), 400

    if "driver_allowance" in data and data["driver_allowance"] not in (None, ""):
        booking.driver_allowance = max(0.0, float(data["driver_allowance"]))
    if "other_charges" in data and data["other_charges"] not in (None, ""):
        booking.other_charges = max(0.0, float(data["other_charges"]))
    if "admin_notes" in data:
        booking.admin_notes = str(data["admin_notes"]).strip()

    db.session.commit()
    return jsonify({"success": True, "booking": booking.to_dict()})
