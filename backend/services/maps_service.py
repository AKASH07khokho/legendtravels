import logging
import requests
from flask import current_app

logger = logging.getLogger(__name__)

USER_AGENT = "LegendTravelsCuddalore/1.0 (https://legendtravels.in; contact: 6380997002)"
NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
OSRM_ROUTE_URL = "https://router.project-osrm.org/route/v1/driving"


def _format_duration(seconds: float) -> str:
    total_minutes = max(1, int(round(seconds / 60)))
    hours, minutes = divmod(total_minutes, 60)
    if hours > 0 and minutes > 0:
        return f"{hours} hr {minutes} min"
    if hours > 0:
        return f"{hours} hr"
    return f"{minutes} min"


def _decode_google_polyline(encoded: str) -> list[list[float]]:
    """Decode Google encoded polyline to [[lat, lng], ...]."""
    points = []
    index = 0
    lat = 0
    lng = 0
    length = len(encoded)
    while index < length:
        shift = 0
        result = 0
        while True:
            b = ord(encoded[index]) - 63
            index += 1
            result |= (b & 0x1F) << shift
            shift += 5
            if b < 0x20:
                break
        dlat = ~(result >> 1) if (result & 1) else (result >> 1)
        lat += dlat

        shift = 0
        result = 0
        while True:
            b = ord(encoded[index]) - 63
            index += 1
            result |= (b & 0x1F) << shift
            shift += 5
            if b < 0x20:
                break
        dlng = ~(result >> 1) if (result & 1) else (result >> 1)
        lng += dlng
        points.append([lat / 1e5, lng / 1e5])
    return points


def autocomplete_places(query: str) -> list[dict]:
    query = (query or "").strip()
    if len(query) < 2:
        return []

    api_key = current_app.config.get("GOOGLE_MAPS_API_KEY", "")
    if api_key:
        try:
            resp = requests.get(
                "https://maps.googleapis.com/maps/api/place/autocomplete/json",
                params={
                    "input": query,
                    "components": "country:in",
                    "key": api_key,
                },
                timeout=6,
            )
            data = resp.json()
            if data.get("status") == "OK":
                return [
                    {
                        "label": pred.get("description", ""),
                        "place_id": pred.get("place_id"),
                        "source": "google_places",
                    }
                    for pred in data.get("predictions", [])[:6]
                ]
        except Exception as exc:
            logger.warning("Google Places autocomplete failed: %s", exc)

    # OpenStreetMap Nominatim fallback (real geocoded Indian places, no API key required)
    try:
        resp = requests.get(
            NOMINATIM_URL,
            params={
                "q": query,
                "format": "json",
                "countrycodes": "in",
                "limit": 6,
                "addressdetails": 1,
            },
            headers={"User-Agent": USER_AGENT},
            timeout=6,
        )
        resp.raise_for_status()
        results = resp.json()
        return [
            {
                "label": item.get("display_name", ""),
                "lat": float(item["lat"]),
                "lng": float(item["lon"]),
                "source": "openstreetmap",
            }
            for item in results
        ]
    except Exception as exc:
        logger.warning("Nominatim autocomplete failed: %s", exc)
        return []


def _geocode_nominatim(place_name: str) -> dict | None:
    search_query = place_name.strip()
    if "india" not in search_query.lower():
        search_query = f"{search_query}, India"
    try:
        resp = requests.get(
            NOMINATIM_URL,
            params={
                "q": search_query,
                "format": "json",
                "countrycodes": "in",
                "limit": 1,
            },
            headers={"User-Agent": USER_AGENT},
            timeout=8,
        )
        resp.raise_for_status()
        data = resp.json()
        if not data:
            return None
        return {
            "name": data[0].get("display_name", place_name),
            "lat": float(data[0]["lat"]),
            "lng": float(data[0]["lon"]),
        }
    except Exception as exc:
        logger.error("Geocoding error for '%s': %s", place_name, exc)
        return None


def _route_google_maps(origin: str, destination: str, api_key: str) -> dict | None:
    try:
        headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": (
                "routes.distanceMeters,routes.duration,"
                "routes.polyline.encodedPolyline,"
                "routes.legs.startLocation,routes.legs.endLocation"
            ),
        }
        payload = {
            "origin": {"address": f"{origin}, India" if "india" not in origin.lower() else origin},
            "destination": {"address": f"{destination}, India" if "india" not in destination.lower() else destination},
            "travelMode": "DRIVE",
            "routingPreference": "TRAFFIC_AWARE",
        }
        resp = requests.post(
            "https://routes.googleapis.com/directions/v2:computeRoutes",
            json=payload,
            headers=headers,
            timeout=10,
        )
        if resp.status_code != 200:
            logger.warning("Google Routes API status %s: %s", resp.status_code, resp.text[:300])
            return None
        data = resp.json()
        routes = data.get("routes") or []
        if not routes:
            return None
        route = routes[0]
        distance_meters = route.get("distanceMeters")
        duration_raw = route.get("duration", "0s")
        duration_seconds = float(str(duration_raw).rstrip("s") or 0)
        encoded = route.get("polyline", {}).get("encodedPolyline", "")
        polyline_coords = _decode_google_polyline(encoded) if encoded else []
        legs = route.get("legs") or []
        start_loc = legs[0].get("startLocation", {}).get("latLng", {}) if legs else {}
        end_loc = legs[0].get("endLocation", {}).get("latLng", {}) if legs else {}

        return {
            "provider": "google_maps_routes",
            "pickup": {
                "name": origin,
                "lat": start_loc.get("latitude"),
                "lng": start_loc.get("longitude"),
            },
            "destination": {
                "name": destination,
                "lat": end_loc.get("latitude"),
                "lng": end_loc.get("longitude"),
            },
            "distance_km": round(float(distance_meters) / 1000.0, 2),
            "duration_seconds": int(round(duration_seconds)),
            "duration_text": _format_duration(duration_seconds),
            "route_coordinates": polyline_coords,
        }
    except Exception as exc:
        logger.warning("Google Routes API failed: %s", exc)
        return None


def _route_osrm(origin: str, destination: str, pickup_coords: dict | None = None, dest_coords: dict | None = None) -> dict:
    p_loc = (
        {"name": origin, "lat": float(pickup_coords["lat"]), "lng": float(pickup_coords["lng"])}
        if pickup_coords and pickup_coords.get("lat") is not None and pickup_coords.get("lng") is not None
        else _geocode_nominatim(origin)
    )
    if not p_loc:
        raise ValueError(f"Could not find pickup location '{origin}'. Please select a valid location in India.")

    d_loc = (
        {"name": destination, "lat": float(dest_coords["lat"]), "lng": float(dest_coords["lng"])}
        if dest_coords and dest_coords.get("lat") is not None and dest_coords.get("lng") is not None
        else _geocode_nominatim(destination)
    )
    if not d_loc:
        raise ValueError(f"Could not find destination '{destination}'. Please select a valid location in India.")

    url = f"{OSRM_ROUTE_URL}/{p_loc['lng']},{p_loc['lat']};{d_loc['lng']},{d_loc['lat']}"
    resp = requests.get(
        url,
        params={
            "overview": "simplified",
            "geometries": "geojson",
            "alternatives": "false",
        },
        headers={"User-Agent": USER_AGENT},
        timeout=12,
    )
    resp.raise_for_status()
    data = resp.json()
    if data.get("code") != "Ok" or not data.get("routes"):
        raise RuntimeError("No driving route could be found between the selected locations.")

    route = data["routes"][0]
    distance_km = round(float(route["distance"]) / 1000.0, 2)
    duration_seconds = float(route["duration"])
    geojson_coords = route.get("geometry", {}).get("coordinates", [])
    # Convert GeoJSON [lng, lat] -> Leaflet [lat, lng]
    route_coords = [[c[1], c[0]] for c in geojson_coords]

    return {
        "provider": "osrm_road_routing",
        "pickup": p_loc,
        "destination": d_loc,
        "distance_km": distance_km,
        "duration_seconds": int(round(duration_seconds)),
        "duration_text": _format_duration(duration_seconds),
        "route_coordinates": route_coords,
    }


def calculate_driving_route(
    origin: str,
    destination: str,
    pickup_coords: dict | None = None,
    dest_coords: dict | None = None,
) -> dict:
    """
    Calculate REAL road distance & duration using Google Maps Routes API when
    GOOGLE_MAPS_API_KEY is configured, or OSRM + Nominatim OpenStreetMap otherwise.
    NEVER fabricates distances: raises ValueError / RuntimeError on failure.
    """
    origin = (origin or "").strip()
    destination = (destination or "").strip()
    if not origin or not destination:
        raise ValueError("Both pickup location and destination are required.")

    api_key = current_app.config.get("GOOGLE_MAPS_API_KEY", "")
    if api_key:
        google_result = _route_google_maps(origin, destination, api_key)
        if google_result:
            return google_result
        logger.info("Falling back to OSRM road routing after Google Routes API returned no result.")

    return _route_osrm(origin, destination, pickup_coords=pickup_coords, dest_coords=dest_coords)
