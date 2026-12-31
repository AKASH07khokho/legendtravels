from models import PricingSetting, Vehicle, VehicleCategory


def get_pricing_settings() -> PricingSetting:
    settings = PricingSetting.query.first()
    if not settings:
        settings = PricingSetting(
            default_rate_per_km=16.0,
            driver_allowance=0.0,
            driver_allowance_configured=False,
            other_charges=0.0,
            round_trip_multiplier=2.0,
            minimum_daily_km=None,
            toll_parking_note=(
                "Tolls, parking, interstate permits, hill charges, and driver allowance "
                "are excluded unless explicitly configured and confirmed."
            ),
        )
    return settings


def resolve_rate_per_km(category: VehicleCategory | None = None, vehicle: Vehicle | None = None) -> float:
    """Single source of truth: active category rate > vehicle rate > default pricing setting."""
    if category and category.rate_per_km and float(category.rate_per_km) > 0:
        return round(float(category.rate_per_km), 2)
    if vehicle:
        if vehicle.category and vehicle.category.rate_per_km:
            return round(float(vehicle.category.rate_per_km), 2)
        if vehicle.rate_per_km and float(vehicle.rate_per_km) > 0:
            return round(float(vehicle.rate_per_km), 2)
    settings = get_pricing_settings()
    return round(float(settings.default_rate_per_km or 16.0), 2)


def calculate_fare_breakdown(
    outbound_km: float,
    trip_type: str = "one_way",
    category: VehicleCategory | None = None,
    vehicle: Vehicle | None = None,
    return_km: float | None = None,
    distance_source: str = "osrm_road_routing",
    is_distance_verified: bool = True,
) -> dict:
    """
    Transparent server-side fare calculation.
    - One Way: outbound_km × rate_per_km
    - Round Trip: uses actual return_km if available; otherwise discloses doubling (× round_trip_multiplier)
    - Tolls, parking, and driver allowance are excluded unless explicitly configured.
    """
    settings = get_pricing_settings()
    rate = resolve_rate_per_km(category=category, vehicle=vehicle)
    normalized_trip = "round_trip" if str(trip_type).lower().replace("-", "_") == "round_trip" else "one_way"

    out_km = round(float(outbound_km), 2)
    if normalized_trip == "round_trip":
        if return_km is not None and float(return_km) > 0:
            ret_km = round(float(return_km), 2)
            return_leg_method = "actual"
            total_km = round(out_km + ret_km, 2)
            multiplier = round(total_km / out_km, 4) if out_km > 0 else 2.0
        else:
            mult = float(settings.round_trip_multiplier or 2.0)
            ret_km = round(out_km * (mult - 1.0), 2)
            return_leg_method = "doubled_estimate"
            total_km = round(out_km * mult, 2)
            multiplier = mult
    else:
        ret_km = 0.0
        return_leg_method = "one_way"
        total_km = out_km
        multiplier = 1.0

    base_fare = round(total_km * rate, 2)
    driver_allowance = round(float(settings.driver_allowance or 0.0), 2) if settings.driver_allowance_configured else 0.0
    other_charges = round(float(settings.other_charges or 0.0), 2)
    estimated_total_with_configured = round(base_fare + driver_allowance + other_charges, 2)

    return {
        "trip_type": normalized_trip,
        "one_way_distance_km": out_km,
        "outbound_km": out_km,
        "return_km": ret_km,
        "return_leg_method": return_leg_method,
        "return_leg_disclosure": (
            "Return leg uses actual road routing distance."
            if return_leg_method == "actual"
            else (
                "Return leg distance is estimated by doubling the one-way distance."
                if return_leg_method == "doubled_estimate"
                else "One-way trip only; return journey is not included."
            )
        ),
        "total_distance_km": total_km,
        "multiplier": multiplier,
        "rate_per_km": rate,
        "base_fare": base_fare,
        "driver_allowance": driver_allowance,
        "driver_allowance_configured": bool(settings.driver_allowance_configured),
        "other_charges": other_charges,
        "estimated_fare": base_fare,
        "estimated_total_with_extras": estimated_total_with_configured,
        "is_estimate": True,
        "distance_source": distance_source,
        "is_distance_verified": bool(is_distance_verified),
        "minimum_daily_km": settings.minimum_daily_km,
        "toll_parking_note": settings.toll_parking_note,
    }
