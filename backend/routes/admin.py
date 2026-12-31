from flask import Blueprint, g, jsonify, request
from sqlalchemy import func
from models import (
    AuditLog,
    BlackoutDate,
    Booking,
    BusinessProfile,
    PrivacySetting,
    User,
    Vehicle,
    db,
)
from services.audit_service import record_audit
from services.auth_service import require_admin, require_roles

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


@admin_bp.route("/dashboard", methods=["GET"])
@require_admin
def dashboard_stats():
    total_vehicles = Vehicle.query.filter_by(is_active=True).count()
    available_vehicles = Vehicle.query.filter_by(is_active=True, availability="Available").count()
    total_customers = User.query.count()
    total_bookings = Booking.query.count()
    pending_bookings = Booking.query.filter_by(booking_status="Pending").count()
    confirmed_bookings = Booking.query.filter_by(booking_status="Confirmed").count()
    declined_bookings = Booking.query.filter_by(booking_status="Declined").count()
    cancelled_bookings = Booking.query.filter_by(booking_status="Cancelled").count()

    estimated_revenue = (
        db.session.query(
            func.coalesce(
                func.sum(func.coalesce(Booking.final_fare, Booking.estimated_fare, 0.0)),
                0.0,
            )
        )
        .filter(Booking.booking_status.in_(["Pending", "Confirmed"]))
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
        .filter(Booking.booking_status == "Confirmed")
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
            "declined_bookings": declined_bookings,
            "cancelled_bookings": cancelled_bookings,
            "estimated_revenue": round(float(estimated_revenue), 2),
            "confirmed_revenue": round(float(confirmed_revenue), 2),
        },
        "recent_bookings": [b.to_dict() for b in recent_bookings],
    })


@admin_bp.route("/customers", methods=["GET"])
@require_roles("owner", "dispatcher")
def list_customers():
    users = User.query.order_by(User.created_at.desc()).all()
    return jsonify({"success": True, "customers": [u.to_dict() for u in users]})


@admin_bp.route("/audit-logs", methods=["GET"])
@require_admin
def list_audit_logs():
    limit = min(200, request.args.get("limit", default=50, type=int))
    logs = AuditLog.query.order_by(AuditLog.created_at.desc()).limit(limit).all()
    return jsonify({"success": True, "logs": [l.to_dict() for l in logs]})


@admin_bp.route("/blackouts", methods=["GET"])
@require_admin
def list_blackouts():
    items = BlackoutDate.query.order_by(BlackoutDate.start_date.asc()).all()
    return jsonify({"success": True, "blackouts": [b.to_dict() for b in items]})


@admin_bp.route("/blackouts", methods=["POST"])
@require_roles("owner", "dispatcher")
def create_blackout():
    data = request.get_json(silent=True) or {}
    vehicle_id = data.get("vehicle_id")
    start_date = str(data.get("start_date", "")).strip()
    end_date = str(data.get("end_date", "")).strip() or start_date
    reason = str(data.get("reason", "Maintenance / Unavailable")).strip()

    if not vehicle_id or not start_date:
        return jsonify({"success": False, "error": "Vehicle and start date are required."}), 400
    if end_date < start_date:
        return jsonify({"success": False, "error": "End date cannot be before start date."}), 400

    v = Vehicle.query.get(int(vehicle_id))
    if not v:
        return jsonify({"success": False, "error": "Vehicle not found."}), 404

    blk = BlackoutDate(
        vehicle_id=v.id,
        start_date=start_date,
        end_date=end_date,
        reason=reason,
        created_by=g.current_admin.username,
    )
    db.session.add(blk)
    db.session.commit()
    record_audit(
        g.current_admin,
        "CREATE_BLACKOUT",
        "blackout_date",
        blk.id,
        f"Blocked {v.vehicle_name} ({start_date} to {end_date}): {reason}",
    )
    return jsonify({"success": True, "blackout": blk.to_dict()}), 201


@admin_bp.route("/blackouts/<int:blk_id>", methods=["DELETE"])
@require_roles("owner", "dispatcher")
def delete_blackout(blk_id: int):
    blk = BlackoutDate.query.get(blk_id)
    if not blk:
        return jsonify({"success": False, "error": "Blackout date not found."}), 404
    db.session.delete(blk)
    db.session.commit()
    record_audit(g.current_admin, "DELETE_BLACKOUT", "blackout_date", blk_id, f"Removed blackout {blk_id}")
    return jsonify({"success": True, "message": "Blackout removed."})


@admin_bp.route("/business-profile", methods=["PUT"])
@require_roles("owner")
def update_business_profile():
    prof = BusinessProfile.query.first()
    if not prof:
        prof = BusinessProfile()
        db.session.add(prof)
    data = request.get_json(silent=True) or {}
    for field, col in (
        ("name", "business_name"),
        ("tagline", "tagline_en"),
        ("tagline_ta", "tagline_ta"),
        ("service_area", "service_area"),
        ("default_pickup", "default_pickup"),
        ("phone", "phone"),
        ("whatsapp", "whatsapp"),
        ("email", "email"),
    ):
        if field in data:
            setattr(prof, col, str(data[field]).strip())
    db.session.commit()
    record_audit(g.current_admin, "UPDATE_BUSINESS_PROFILE", "business_profile", prof.id, "Updated business profile")
    return jsonify({"success": True, "business": prof.to_dict()})


@admin_bp.route("/privacy-settings", methods=["GET"])
@require_admin
def get_privacy_settings():
    p = PrivacySetting.query.first()
    return jsonify({"success": True, "privacy": p.to_dict() if p else {}})


@admin_bp.route("/privacy-settings", methods=["PUT"])
@require_roles("owner")
def update_privacy_settings():
    p = PrivacySetting.query.first()
    if not p:
        p = PrivacySetting()
        db.session.add(p)
    data = request.get_json(silent=True) or {}
    if "retention_days" in data:
        p.retention_days = max(30, int(data["retention_days"]))
    for k in ("privacy_notice_en", "privacy_notice_ta", "refund_policy_note"):
        if k in data:
            setattr(p, k, str(data[k]).strip())
    db.session.commit()
    record_audit(g.current_admin, "UPDATE_PRIVACY", "privacy_settings", p.id, "Updated privacy/retention settings")
    return jsonify({"success": True, "privacy": p.to_dict()})
