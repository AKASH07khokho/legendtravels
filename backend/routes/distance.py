from flask import Blueprint, jsonify, request
from models import Vehicle
from services.maps_service import autocomplete_places, calculate_driving_route
from services.pricing_service import calculate_fare_breakdown

distance_bp = Blueprint("distance", __name__, url_prefix="/api/distance")


@distance_bp.route("/autocomplete", methods=["GET"])
def autocomplete():
    query = request.args.get("q", "").strip()
    if len(query) < 2:
        return jsonify({"success": True, "suggestions": []})
    suggestions = autocomplete_places(query)
    return jsonify({"success": True, "suggestions": suggestions})


@distance_bp.route("/calculate", methods=["POST"])
def calculate_distance_and_fare():
    data = request.get_json(silent=True) or {}
    pickup = str(data.get("pickup", "")).strip()
    destination = str(data.get("destination", "")).strip()
    trip_type = str(data.get("trip_type", "one_way")).strip().lower()
    vehicle_id = data.get("vehicle_id")
    pickup_coords = data.get("pickup_coords")
    dest_coords = data.get("dest_coords")

    if not pickup or not destination:
        return jsonify({
            "success": False,
            "error": "Please enter both Pickup Location and Destination.",
        }), 400

    vehicle = None
    if vehicle_id not in (None, "", "null"):
        try:
            vehicle = Vehicle.query.get(int(vehicle_id))
        except (TypeError, ValueError):
            vehicle = None

    try:
        route = calculate_driving_route(
            pickup,
            destination,
            pickup_coords=pickup_coords,
            dest_coords=dest_coords,
        )
    except ValueError as exc:
        return jsonify({
            "success": False,
            "error": str(exc),
            "allow_manual_enquiry": True,
        }), 404
    except Exception as exc:
        return jsonify({
            "success": False,
            "error": (
                "Unable to calculate live road distance right now. "
                "Please double-check the location names or submit a manual enquiry."
            ),
            "details": str(exc),
            "allow_manual_enquiry": True,
        }), 502

    one_way_fare = calculate_fare_breakdown(
        route["distance_km"], trip_type="one_way", vehicle=vehicle
    )
    round_trip_fare = calculate_fare_breakdown(
        route["distance_km"], trip_type="round_trip", vehicle=vehicle
    )
    selected_fare = round_trip_fare if trip_type.replace("-", "_") == "round_trip" else one_way_fare

    return jsonify({
        "success": True,
        "route": route,
        "fare": selected_fare,
        "one_way_fare": one_way_fare,
        "round_trip_fare": round_trip_fare,
        "vehicle": vehicle.to_dict() if vehicle else None,
    })
