from flask import Blueprint, jsonify, request
from models import Destination, db
from services.auth_service import require_admin

destinations_bp = Blueprint("destinations", __name__, url_prefix="/api/destinations")


@destinations_bp.route("", methods=["GET"])
def list_destinations():
    popular_only = request.args.get("popular", "").lower() == "true"
    query = Destination.query
    if popular_only:
        query = query.filter_by(is_popular=True)
    items = query.order_by(Destination.id.asc()).all()
    return jsonify({"success": True, "destinations": [d.to_dict() for d in items]})


@destinations_bp.route("", methods=["POST"])
@require_admin
def create_destination():
    data = request.get_json(silent=True) or {}
    name = str(data.get("destination_name", "")).strip()
    if not name:
        return jsonify({"success": False, "error": "Destination name is required."}), 400
    if Destination.query.filter_by(destination_name=name).first():
        return jsonify({"success": False, "error": "Destination already exists."}), 409

    item = Destination(
        destination_name=name,
        state=str(data.get("state", "Tamil Nadu")).strip(),
        description=str(data.get("description", "")).strip(),
        image=str(data.get("image", "/images/hero-bus.png")).strip() or "/images/hero-bus.png",
        is_popular=bool(data.get("is_popular", True)),
    )
    db.session.add(item)
    db.session.commit()
    return jsonify({"success": True, "destination": item.to_dict()}), 201


@destinations_bp.route("/<int:dest_id>", methods=["DELETE"])
@require_admin
def delete_destination(dest_id: int):
    item = Destination.query.get(dest_id)
    if not item:
        return jsonify({"success": False, "error": "Destination not found."}), 404
    db.session.delete(item)
    db.session.commit()
    return jsonify({"success": True, "message": "Destination deleted."})
