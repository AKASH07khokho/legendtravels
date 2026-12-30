from flask import Blueprint, jsonify, request
from models import PricingSetting, db
from services.auth_service import require_admin
from services.pricing_service import get_pricing_settings

pricing_bp = Blueprint("pricing", __name__, url_prefix="/api/pricing")


@pricing_bp.route("", methods=["GET"])
def get_pricing():
    settings = get_pricing_settings()
    return jsonify({"success": True, "pricing": settings.to_dict()})


@pricing_bp.route("", methods=["PUT"])
@require_admin
def update_pricing():
    settings = PricingSetting.query.first()
    if not settings:
        settings = PricingSetting()
        db.session.add(settings)

    data = request.get_json(silent=True) or {}
    if "default_rate_per_km" in data:
        try:
            rate = float(data["default_rate_per_km"])
            if rate <= 0:
                raise ValueError()
            settings.default_rate_per_km = rate
        except (TypeError, ValueError):
            return jsonify({"success": False, "error": "Default rate per km must be greater than 0."}), 400
    if "driver_allowance" in data:
        try:
            settings.driver_allowance = max(0.0, float(data["driver_allowance"]))
        except (TypeError, ValueError):
            return jsonify({"success": False, "error": "Invalid driver allowance."}), 400
    if "other_charges" in data:
        try:
            settings.other_charges = max(0.0, float(data["other_charges"]))
        except (TypeError, ValueError):
            return jsonify({"success": False, "error": "Invalid other charges."}), 400
    if "round_trip_multiplier" in data:
        try:
            mult = float(data["round_trip_multiplier"])
            if mult < 1 or mult > 3:
                raise ValueError()
            settings.round_trip_multiplier = mult
        except (TypeError, ValueError):
            return jsonify({"success": False, "error": "Round trip multiplier must be between 1 and 3."}), 400
    if "toll_parking_note" in data:
        settings.toll_parking_note = str(data["toll_parking_note"]).strip() or settings.toll_parking_note

    db.session.commit()
    return jsonify({"success": True, "pricing": settings.to_dict()})
