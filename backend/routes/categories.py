from flask import Blueprint, g, jsonify, request
from models import Vehicle, VehicleCategory, db
from services.audit_service import record_audit
from services.auth_service import require_roles

categories_bp = Blueprint("categories", __name__, url_prefix="/api/categories")


@categories_bp.route("", methods=["GET"])
def list_categories():
    include_inactive = request.args.get("include_inactive", "").lower() == "true"
    q = VehicleCategory.query
    if not include_inactive:
        q = q.filter_by(is_active=True)
    items = q.order_by(VehicleCategory.sort_order.asc(), VehicleCategory.seating_capacity.asc()).all()
    return jsonify({
        "success": True,
        "categories": [c.to_dict(include_counts=True) for c in items],
    })


@categories_bp.route("/<string:category_id>", methods=["GET"])
def get_category(category_id: str):
    cat = VehicleCategory.query.get(category_id)
    if not cat:
        return jsonify({"success": False, "error": f"Vehicle category '{category_id}' not found."}), 404
    return jsonify({"success": True, "category": cat.to_dict(include_counts=True)})


@categories_bp.route("/<string:category_id>", methods=["PUT", "PATCH"])
@require_roles("owner", "dispatcher")
def update_category(category_id: str):
    cat = VehicleCategory.query.get(category_id)
    if not cat:
        return jsonify({"success": False, "error": "Vehicle category not found."}), 404

    data = request.get_json(silent=True) or {}
    old_rate = cat.rate_per_km

    if "name_en" in data and str(data["name_en"]).strip():
        cat.name_en = str(data["name_en"]).strip()
    if "name_ta" in data and str(data["name_ta"]).strip():
        cat.name_ta = str(data["name_ta"]).strip()
    if "seating_capacity" in data:
        try:
            cap = int(data["seating_capacity"])
            if cap < 1 or cap > 100:
                raise ValueError()
            cat.seating_capacity = cap
        except (TypeError, ValueError):
            return jsonify({"success": False, "error": "Seating capacity must be 1–100."}), 400
    if "rate_per_km" in data:
        try:
            rate = float(data["rate_per_km"])
            if rate <= 0:
                raise ValueError()
            cat.rate_per_km = rate
            # Sync linked physical vehicles so every fleet view reflects the single source of truth
            Vehicle.query.filter_by(category_id=cat.id).update({"rate_per_km": rate})
        except (TypeError, ValueError):
            return jsonify({"success": False, "error": "Rate per km must be greater than 0."}), 400
    if "ac_type" in data:
        cat.ac_type = str(data["ac_type"]).strip() or cat.ac_type
    if "luggage_capacity" in data:
        cat.luggage_capacity = str(data["luggage_capacity"]).strip()
    if "facilities" in data:
        if isinstance(data["facilities"], list):
            cat.facilities = ", ".join(str(x).strip() for x in data["facilities"] if str(x).strip())
        else:
            cat.facilities = str(data["facilities"]).strip()
    if "description_en" in data:
        cat.description_en = str(data["description_en"]).strip()
    if "description_ta" in data:
        cat.description_ta = str(data["description_ta"]).strip()
    if "image" in data and str(data["image"]).strip():
        cat.image = str(data["image"]).strip()
    if "is_active" in data:
        cat.is_active = bool(data["is_active"])

    db.session.commit()
    record_audit(
        g.current_admin,
        "UPDATE_CATEGORY",
        "vehicle_category",
        cat.id,
        f"Updated category {cat.id} (rate ₹{old_rate} → ₹{cat.rate_per_km}/km)",
        {"old_rate": old_rate, "new_rate": cat.rate_per_km, "is_active": cat.is_active},
    )
    return jsonify({"success": True, "category": cat.to_dict(include_counts=True)})
