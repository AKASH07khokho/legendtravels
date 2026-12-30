import os
import uuid
from flask import Blueprint, current_app, jsonify, request
from werkzeug.utils import secure_filename
from models import Vehicle, db
from services.auth_service import require_admin
from services.pricing_service import get_pricing_settings

vehicles_bp = Blueprint("vehicles", __name__, url_prefix="/api/vehicles")


def _allowed_file(filename: str) -> bool:
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in current_app.config["ALLOWED_EXTENSIONS"]
    )


def _save_upload(file_obj) -> str | None:
    if not file_obj or not file_obj.filename:
        return None
    if not _allowed_file(file_obj.filename):
        raise ValueError("Only PNG, JPG, JPEG, and WEBP image files are allowed.")
    ext = file_obj.filename.rsplit(".", 1)[1].lower()
    filename = f"{uuid.uuid4().hex}_{secure_filename(file_obj.filename.rsplit('.', 1)[0])[:40]}.{ext}"
    save_path = os.path.join(current_app.config["UPLOAD_FOLDER"], filename)
    file_obj.save(save_path)
    return f"/api/uploads/{filename}"


@vehicles_bp.route("", methods=["GET"])
def list_vehicles():
    vehicle_type = request.args.get("vehicle_type", "").strip()
    ac_type = request.args.get("ac_type", "").strip()
    availability = request.args.get("availability", "").strip()
    min_seats = request.args.get("min_seats", type=int)

    query = Vehicle.query
    if vehicle_type and vehicle_type.lower() != "all":
        query = query.filter(Vehicle.vehicle_type.ilike(f"%{vehicle_type}%"))
    if ac_type and ac_type.lower() != "all":
        query = query.filter(Vehicle.ac_type.ilike(ac_type))
    if availability and availability.lower() != "all":
        query = query.filter(Vehicle.availability.ilike(availability))
    if min_seats:
        query = query.filter(Vehicle.seating_capacity >= min_seats)

    vehicles = query.order_by(Vehicle.seating_capacity.asc(), Vehicle.id.asc()).all()
    return jsonify({"success": True, "vehicles": [v.to_dict() for v in vehicles]})


@vehicles_bp.route("/<int:vehicle_id>", methods=["GET"])
def get_vehicle(vehicle_id: int):
    vehicle = Vehicle.query.get(vehicle_id)
    if not vehicle:
        return jsonify({"success": False, "error": "Vehicle not found."}), 404
    return jsonify({"success": True, "vehicle": vehicle.to_dict()})


@vehicles_bp.route("/upload-image", methods=["POST"])
@require_admin
def upload_vehicle_image():
    if "image" not in request.files:
        return jsonify({"success": False, "error": "No image file provided."}), 400
    try:
        image_url = _save_upload(request.files["image"])
    except ValueError as exc:
        return jsonify({"success": False, "error": str(exc)}), 400
    if not image_url:
        return jsonify({"success": False, "error": "Invalid image file."}), 400
    return jsonify({"success": True, "image_url": image_url})


@vehicles_bp.route("", methods=["POST"])
@require_admin
def create_vehicle():
    data = request.get_json(silent=True) or {}
    settings = get_pricing_settings()

    vehicle_name = str(data.get("vehicle_name", "")).strip()
    vehicle_type = str(data.get("vehicle_type", "")).strip()
    if not vehicle_name or not vehicle_type:
        return jsonify({"success": False, "error": "Vehicle name and category type are required."}), 400

    try:
        seating_capacity = int(data.get("seating_capacity", 12))
        if seating_capacity < 1 or seating_capacity > 100:
            raise ValueError()
    except (TypeError, ValueError):
        return jsonify({"success": False, "error": "Seating capacity must be a valid number (1–100)."}), 400

    try:
        rate_per_km = float(data.get("rate_per_km", settings.default_rate_per_km or 16.0))
        if rate_per_km <= 0:
            raise ValueError()
    except (TypeError, ValueError):
        return jsonify({"success": False, "error": "Rate per km must be a positive number."}), 400

    vehicle = Vehicle(
        vehicle_name=vehicle_name,
        seating_capacity=seating_capacity,
        vehicle_type=vehicle_type,
        ac_type=str(data.get("ac_type", "AC")).strip() or "AC",
        rate_per_km=rate_per_km,
        image=str(data.get("image", "/images/hero-bus.png")).strip() or "/images/hero-bus.png",
        interior_image=str(data.get("interior_image", "/images/bus-interior.png")).strip() or "/images/bus-interior.png",
        luggage_capacity=str(data.get("luggage_capacity", "Standard Luggage Space")).strip(),
        facilities=str(data.get("facilities", "AC, Pushback Seats, Music System, Charging Points")).strip(),
        description=str(data.get("description", "")).strip(),
        availability=str(data.get("availability", "Available")).strip() or "Available",
    )
    db.session.add(vehicle)
    db.session.commit()
    return jsonify({"success": True, "vehicle": vehicle.to_dict()}), 201


@vehicles_bp.route("/<int:vehicle_id>", methods=["PUT"])
@require_admin
def update_vehicle(vehicle_id: int):
    vehicle = Vehicle.query.get(vehicle_id)
    if not vehicle:
        return jsonify({"success": False, "error": "Vehicle not found."}), 404

    data = request.get_json(silent=True) or {}
    if "vehicle_name" in data:
        vehicle.vehicle_name = str(data["vehicle_name"]).strip() or vehicle.vehicle_name
    if "vehicle_type" in data:
        vehicle.vehicle_type = str(data["vehicle_type"]).strip() or vehicle.vehicle_type
    if "seating_capacity" in data:
        try:
            cap = int(data["seating_capacity"])
            if cap < 1 or cap > 100:
                raise ValueError()
            vehicle.seating_capacity = cap
        except (TypeError, ValueError):
            return jsonify({"success": False, "error": "Invalid seating capacity."}), 400
    if "ac_type" in data:
        vehicle.ac_type = str(data["ac_type"]).strip() or vehicle.ac_type
    if "rate_per_km" in data:
        try:
            rate = float(data["rate_per_km"])
            if rate <= 0:
                raise ValueError()
            vehicle.rate_per_km = rate
        except (TypeError, ValueError):
            return jsonify({"success": False, "error": "Invalid rate per km."}), 400
    if "image" in data:
        vehicle.image = str(data["image"]).strip() or vehicle.image
    if "interior_image" in data:
        vehicle.interior_image = str(data["interior_image"]).strip() or vehicle.interior_image
    if "luggage_capacity" in data:
        vehicle.luggage_capacity = str(data["luggage_capacity"]).strip()
    if "facilities" in data:
        if isinstance(data["facilities"], list):
            vehicle.facilities = ", ".join(str(x).strip() for x in data["facilities"] if str(x).strip())
        else:
            vehicle.facilities = str(data["facilities"]).strip()
    if "description" in data:
        vehicle.description = str(data["description"]).strip()
    if "availability" in data:
        vehicle.availability = str(data["availability"]).strip() or vehicle.availability

    db.session.commit()
    return jsonify({"success": True, "vehicle": vehicle.to_dict()})


@vehicles_bp.route("/<int:vehicle_id>", methods=["DELETE"])
@require_admin
def delete_vehicle(vehicle_id: int):
    vehicle = Vehicle.query.get(vehicle_id)
    if not vehicle:
        return jsonify({"success": False, "error": "Vehicle not found."}), 404
    db.session.delete(vehicle)
    db.session.commit()
    return jsonify({"success": True, "message": "Vehicle deleted successfully."})
