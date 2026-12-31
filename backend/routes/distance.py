from flask import Blueprint, jsonify, request
from models import Vehicle, VehicleCategory
from services.maps_service import autocomplete_places, calculate_driving_route
from services.pricing_service import calculate_fare_breakdown

distance_bp = Blueprint("distance", __name__, url_prefix="/api/distance")


@distance_bp.route("/autocomplete", methods=["GET"])
def autocomplete():
    query = request.args.get("q", "").strip()
    if len(query) < 2:
        return jsonify({"success": True, "suggestions": []})
    return jsonify({"success": True, "suggestions": autocomplete_places(query)})


@distance_bp.route("/calculate", methods=["POST"])
def calculate_distance_and_fare():
    data = request.get_json(silent=True) or {}
    pickup = str(data.get("pickup", "")).strip()
    destination = str(data.get("destination", "")).strip()
    trip_type = str(data.get("trip_type", "one_way")).strip().lower()
    category_id = str(data.get("category_id") or "").strip() or None
    vehicle_id = data.get("vehicle_id")
    pickup_coords = data.get("pickup_coords")
    dest_coords = data.get("dest_coords")

    if not pickup or not destination:
        return jsonify({"success": False, "error": "Please enter both starting location and destination."}), 400
    if pickup.lower() == destination.lower():
        return jsonify({"success": False, "error": "Starting location and destination must be different."}), 400

    category = VehicleCategory.query.get(category_id) if category_id else None
    vehicle = None
    if vehicle_id not in (None, "", "null"):
        try:
            vehicle = Vehicle.query.get(int(vehicle_id))
        except (TypeError, ValueError):
            vehicle = None
    if not category and vehicle:
        category = vehicle.category

    try:
        route = calculate_driving_route(
            pickup,
            destination,
            pickup_coords=pickup_coords,
            dest_coords=dest_coords,
            trip_type=trip_type,
        )
    except ValueError as exc:
        return jsonify({
            "success": False,
            "error": str(exc),
            "allow_manual_distance": True,
            "allow_enquiry_without_quote": True,
        }), 404
    except Exception as exc:
        return jsonify({
            "success": False,
            "error": (
                "Live road routing is currently unavailable. You may enter a manual distance "
                "(labelled unverified) or submit an enquiry without a quote."
            ),
            "allow_manual_distance": True,
            "allow_enquiry_without_quote": True,
        }), 502

    one_way_fare = calculate_fare_breakdown(
        route["distance_km"],
        trip_type="one_way",
        category=category,
        vehicle=vehicle,
        distance_source=route["provider"],
        is_distance_verified=True,
    )
    round_trip_fare = calculate_fare_breakdown(
        route["distance_km"],
        trip_type="round_trip",
        category=category,
        vehicle=vehicle,
        return_km=route.get("return_km"),
        distance_source=route["provider"],
        is_distance_verified=True,
    )
    selected_fare = round_trip_fare if trip_type.replace("-", "_") == "round_trip" else one_way_fare

    return jsonify({
        "success": True,
        "route": route,
        "fare": selected_fare,
        "one_way_fare": one_way_fare,
        "round_trip_fare": round_trip_fare,
        "category": category.to_dict(include_counts=True) if category else None,
        "vehicle": vehicle.to_dict() if vehicle else None,
    })


@distance_bp.route("/estimate-manual", methods=["POST"])
def estimate_manual_distance():
    """Server-side fare calculation for manually entered (unverified) distance."""
    data = request.get_json(silent=True) or {}
    trip_type = str(data.get("trip_type", "one_way")).strip().lower()
    category_id = str(data.get("category_id") or "").strip() or None
    try:
        outbound_km = float(data.get("manual_distance_km"))
        if outbound_km <= 0 or outbound_km > 10000:
            raise ValueError()
    except (TypeError, ValueError):
        return jsonify({"success": False, "error": "Please enter a valid positive distance in km."}), 400

    category = VehicleCategory.query.get(category_id) if category_id else None
    one_way = calculate_fare_breakdown(
        outbound_km,
        trip_type="one_way",
        category=category,
        distance_source="manual_unverified",
        is_distance_verified=False,
    )
    round_trip = calculate_fare_breakdown(
        outbound_km,
        trip_type="round_trip",
        category=category,
        distance_source="manual_unverified",
        is_distance_verified=False,
    )
    return jsonify({
        "success": True,
        "is_unverified": True,
        "fare": round_trip if trip_type.replace("-", "_") == "round_trip" else one_way,
        "one_way_fare": one_way,
        "round_trip_fare": round_trip,
    })
