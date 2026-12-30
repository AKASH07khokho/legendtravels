from models import PricingSetting, Vehicle


def get_pricing_settings() -> PricingSetting:
    settings = PricingSetting.query.first()
    if not settings:
        settings = PricingSetting(
            default_rate_per_km=16.0,
            driver_allowance=500.0,
            other_charges=0.0,
            round_trip_multiplier=2.0,
            toll_parking_note="Toll, parking, interstate permit & hills charges (if applicable) are billed separately at actuals.",
        )
    return settings


def resolve_rate_per_km(vehicle: Vehicle | None = None) -> float:
    if vehicle and vehicle.rate_per_km and float(vehicle.rate_per_km) > 0:
        return round(float(vehicle.rate_per_km), 2)
    settings = get_pricing_settings()
    return round(float(settings.default_rate_per_km or 16.0), 2)


def calculate_fare_breakdown(
    one_way_distance_km: float,
    trip_type: str = "one_way",
    vehicle: Vehicle | None = None,
    include_driver_allowance: bool = True,
) -> dict:
    """
    Calculates transparent fare breakdown using actual road distance.
    Formula:
      One Way Fare = Road Distance × Rate per KM
      Round Trip Fare = (Road Distance × round_trip_multiplier) × Rate per KM
    Driver allowance, toll, parking and other charges are itemized separately.
    """
    settings = get_pricing_settings()
    rate = resolve_rate_per_km(vehicle)
    normalized_trip = "round_trip" if str(trip_type).lower().replace("-", "_") == "round_trip" else "one_way"

    one_way_km = round(float(one_way_distance_km), 2)
    multiplier = float(settings.round_trip_multiplier or 2.0) if normalized_trip == "round_trip" else 1.0
    total_km = round(one_way_km * multiplier, 2)

    base_fare = round(total_km * rate, 2)
    driver_allowance = round(float(settings.driver_allowance or 0.0), 2) if include_driver_allowance else 0.0
    other_charges = round(float(settings.other_charges or 0.0), 2)
    estimated_total_with_extras = round(base_fare + driver_allowance + other_charges, 2)

    return {
        "trip_type": normalized_trip,
        "one_way_distance_km": one_way_km,
        "total_distance_km": total_km,
        "multiplier": multiplier,
        "rate_per_km": rate,
        "base_fare": base_fare,
        "driver_allowance": driver_allowance,
        "other_charges": other_charges,
        "estimated_fare": base_fare,
        "estimated_total_with_extras": estimated_total_with_extras,
        "is_estimate": True,
        "toll_parking_note": settings.toll_parking_note,
        "pricing_note": (
            f"Estimated {normalized_trip.replace('_', ' ').title()} Fare: "
            f"{total_km:.1f} km × ₹{rate:.0f}/km = ₹{base_fare:,.0f}. "
            "This is an estimate only; toll, parking, permits, and driver allowance are shown separately. "
            "Contact LEGEND TRAVELS for your final confirmed quotation."
        ),
    }
