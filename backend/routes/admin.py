from flask import Blueprint, jsonify
from sqlalchemy import func
from models import Booking, User, Vehicle, db
from services.auth_service import require_admin

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.route("/dashboard", methods=["GET"])
@require_admin
def dashboard_stats():
    total_vehicles = Vehicle.query.count()
    available_vehicles = Vehicle.query.filter_by(availability="Available").count()
    total_customers = User.query.count()
    total_bookings = Booking.query.count()
    pending_bookings = Booking.query.filter_by(booking_status="pending").count()
    confirmed_bookings = Booking.query.filter_by(booking_status="confirmed").count()
    completed_journeys = Booking.query.filter_by(booking_status="completed").count()
    rejected_bookings = Booking.query.filter_by(booking_status="rejected").count()
    cancelled_bookings = Booking.query.filter_by(booking_status="cancelled").count()

    estimated_revenue = (
        db.session.query(
            func.coalesce(
                func.sum(func.coalesce(Booking.final_fare, Booking.estimated_fare, 0.0)),
                0.0,
            )
        )
        .filter(Booking.booking_status.in_(["pending", "confirmed", "completed"]))
        .scalar()
        or 0.0
    )

    confirmed_revenue = (
        db.session.query(
            func.coalesce(
                func.sum(func.coalesce(Booking.final_fare, Booking.estimated_fare, 0.0)),
                0.0,
            )
        )
        .filter(Booking.booking_status.in_(["confirmed", "completed"]))
        .scalar()
        or 0.0
    )

    recent_bookings = Booking.query.order_by(Booking.created_at.desc()).limit(6).all()

    return jsonify({
        "success": True,
        "stats": {
            "total_vehicles": total_vehicles,
            "available_vehicles": available_vehicles,
            "total_customers": total_customers,
            "total_bookings": total_bookings,
            "pending_bookings": pending_bookings,
            "confirmed_bookings": confirmed_bookings,
            "completed_journeys": completed_journeys,
            "rejected_bookings": rejected_bookings,
            "cancelled_bookings": cancelled_bookings,
            "estimated_revenue": round(float(estimated_revenue), 2),
            "confirmed_revenue": round(float(confirmed_revenue), 2),
        },
        "recent_bookings": [b.to_dict() for b in recent_bookings],
    })


@admin_bp.route("/customers", methods=["GET"])
@require_admin
def list_customers():
    users = User.query.order_by(User.created_at.desc()).all()
    return jsonify({"success": True, "customers": [u.to_dict() for u in users]})
