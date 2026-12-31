from config import Config
from models import (
    BusinessProfile,
    Destination,
    PricingSetting,
    PrivacySetting,
    Vehicle,
    VehicleCategory,
    db,
)

# Stable IDs preserved across every view, deep link, booking, and migration
INITIAL_CATEGORIES = [
    {
        "id": "van12",
        "name_en": "12-Seater Tourist Van",
        "name_ta": "12 இருக்கை சுற்றுலா வேன்",
        "seating_capacity": 12,
        "rate_per_km": 16.0,
        "ac_type": "AC",
        "luggage_capacity": "Confirm with operator",
        "facilities": "AC, Pushback Seats, Music System, Charging Points",
        "description_en": "Compact group van suitable for family pilgrimages, airport drops, and coastal trips from Cuddalore.",
        "description_ta": "குடும்ப ஆன்மிகப் பயணங்கள், விமான நிலையப் பயணங்கள் மற்றும் கடற்கரை சுற்றுலாக்களுக்கு ஏற்ற 12 இருக்கை வேன்.",
        "image": "/images/van-12.png",
        "is_active": True,
        "sort_order": 1,
    },
    {
        "id": "tempo17",
        "name_en": "17-Seater Tempo Traveller",
        "name_ta": "17 இருக்கை டெம்போ டிராவலர்",
        "seating_capacity": 17,
        "rate_per_km": 16.0,
        "ac_type": "AC",
        "luggage_capacity": "Confirm with operator",
        "facilities": "AC, Pushback Seats, Audio System, Charging Points",
        "description_en": "Popular group vehicle for Sabarimala, Tirupati, Rameswaram, and hill-station family tours.",
        "description_ta": "சபரிமலை, திருப்பதி, ராமேஸ்வரம் மற்றும் மலைவாசஸ்தல குடும்பப் பயணங்களுக்கு ஏற்ற 17 இருக்கை வாகனம்.",
        "image": "/images/tempo-17.png",
        "is_active": True,
        "sort_order": 2,
    },
    {
        "id": "mini21",
        "name_en": "21-Seater Mini Bus",
        "name_ta": "21 இருக்கை மினி பஸ்",
        "seating_capacity": 21,
        "rate_per_km": 16.0,
        "ac_type": "AC",
        "luggage_capacity": "Confirm with operator",
        "facilities": "AC, Reclining Seats, Audio System, Charging Points",
        "description_en": "Spacious 21-seat mini bus ideal for weddings, temple circuits, college excursions, and larger groups.",
        "description_ta": "திருமணங்கள், கோவில் சுற்றுலாக்கள் மற்றும் பெரிய குழுப் பயணங்களுக்கு ஏற்ற 21 இருக்கை மினி பஸ்.",
        "image": "/images/legend-main.jpg",
        "is_active": True,
        "sort_order": 3,
    },
]

INITIAL_VEHICLES = [
    {
        "category_id": "van12",
        "vehicle_name": "12-Seater Tourist Van (Unit 1)",
        "registration_number": "Confirm Reg #",
        "seating_capacity": 12,
        "vehicle_type": "12-Seater Tourist Van",
        "ac_type": "AC",
        "rate_per_km": 16.0,
        "image": "/images/van-12.png",
        "interior_image": "/images/legend-main.jpg",
        "luggage_capacity": "Confirm with operator",
        "facilities": "AC, Pushback Seats, Music System, Charging Points",
        "description": "Physical unit placeholder — operator should confirm exact registration number and fleet count.",
        "availability": "Available",
        "is_active": True,
    },
    {
        "category_id": "tempo17",
        "vehicle_name": "17-Seater Tempo Traveller (Unit 1)",
        "registration_number": "Confirm Reg #",
        "seating_capacity": 17,
        "vehicle_type": "17-Seater Tempo Traveller",
        "ac_type": "AC",
        "rate_per_km": 16.0,
        "image": "/images/tempo-17.png",
        "interior_image": "/images/legend-main.jpg",
        "luggage_capacity": "Confirm with operator",
        "facilities": "AC, Pushback Seats, Audio System, Charging Points",
        "description": "Physical unit placeholder — operator should confirm exact registration number and fleet count.",
        "availability": "Available",
        "is_active": True,
    },
    {
        "category_id": "mini21",
        "vehicle_name": "21-Seater Mini Bus (TN-31-DYS204)",
        "registration_number": "TN-31-DYS204",
        "seating_capacity": 21,
        "vehicle_type": "21-Seater Mini Bus",
        "ac_type": "AC",
        "rate_per_km": 16.0,
        "image": "/images/legend-main.jpg",
        "interior_image": "/images/legend-main.jpg",
        "luggage_capacity": "Confirm with operator",
        "facilities": "AC, Reclining Seats, Audio System, Charging Points",
        "description": "Flagship 21-seat Legend Travels mini bus based in Cuddalore.",
        "availability": "Available",
        "is_active": True,
    },
]

INITIAL_DESTINATIONS = [
    {"destination_name": "Chennai", "state": "Tamil Nadu", "description": "Airport transfers, city travel, and family visits from Cuddalore.", "image": "/images/legend-main.jpg", "is_popular": True},
    {"destination_name": "Pondicherry", "state": "Puducherry", "description": "Short coastal rides to White Town, Promenade Beach, and Auroville.", "image": "/images/legend-main.jpg", "is_popular": True},
    {"destination_name": "Tirupati", "state": "Andhra Pradesh", "description": "Group pilgrimage travel to Sri Venkateswara Temple, Tirumala.", "image": "/images/legend-main.jpg", "is_popular": True},
    {"destination_name": "Rameswaram", "state": "Tamil Nadu", "description": "Pilgrimage journeys to Ramanathaswamy Temple and Dhanushkodi.", "image": "/images/legend-main.jpg", "is_popular": True},
    {"destination_name": "Madurai", "state": "Tamil Nadu", "description": "Temple city group tours featuring Meenakshi Amman Temple.", "image": "/images/legend-main.jpg", "is_popular": True},
    {"destination_name": "Kodaikanal", "state": "Tamil Nadu", "description": "Hill-station trips to misty lakes, pine forests, and viewpoints.", "image": "/images/legend-main.jpg", "is_popular": True},
    {"destination_name": "Ooty", "state": "Tamil Nadu", "description": "Nilgiris hill-station travel across Ooty, Coonoor, and tea estates.", "image": "/images/legend-main.jpg", "is_popular": True},
    {"destination_name": "Sabarimala", "state": "Kerala", "description": "Group pilgrimage travel for Ayyappa devotees with hill-road drivers.", "image": "/images/legend-main.jpg", "is_popular": True},
    {"destination_name": "Bangalore", "state": "Karnataka", "description": "Group corporate trips, weddings, and weekend getaways.", "image": "/images/legend-main.jpg", "is_popular": True},
    {"destination_name": "Kerala", "state": "Kerala", "description": "Multi-day tours to Munnar, Alleppey, Wayanad, and Guruvayur.", "image": "/images/legend-main.jpg", "is_popular": True},
]


def seed_database():
    """
    Idempotently seed business profile, privacy settings, pricing, stable vehicle
    categories (van12, tempo17, mini21), physical vehicles, and destinations.
    IMPORTANT: Does NOT create default admin passwords!
    Use `python scripts/create_operator.py --username <name> --role owner`.
    """
    if BusinessProfile.query.count() == 0:
        db.session.add(
            BusinessProfile(
                business_name=Config.DEFAULT_BUSINESS_NAME,
                tagline_en=Config.DEFAULT_TAGLINE,
                tagline_ta="உங்கள் பயணம், எங்கள் பொறுப்பு.",
                service_area=Config.DEFAULT_LOCATION,
                default_pickup=Config.DEFAULT_PICKUP,
                phone=Config.DEFAULT_PHONE,
                whatsapp=Config.DEFAULT_WHATSAPP,
            )
        )

    if PrivacySetting.query.count() == 0:
        db.session.add(PrivacySetting())

    if PricingSetting.query.count() == 0:
        db.session.add(
            PricingSetting(
                default_rate_per_km=Config.DEFAULT_RATE_PER_KM,
                driver_allowance=0.0,
                driver_allowance_configured=False,
                other_charges=0.0,
                round_trip_multiplier=2.0,
                minimum_daily_km=None,
            )
        )

    for cat in INITIAL_CATEGORIES:
        if VehicleCategory.query.get(cat["id"]) is None:
            db.session.add(VehicleCategory(**cat))

    db.session.flush()

    if Vehicle.query.count() == 0:
        for v in INITIAL_VEHICLES:
            db.session.add(Vehicle(**v))
    else:
        # Backfill category_id on legacy physical vehicle records by seating capacity only
        for v in Vehicle.query.all():
            if not v.category_id:
                if v.seating_capacity <= 12:
                    v.category_id = "van12"
                elif v.seating_capacity <= 17:
                    v.category_id = "tempo17"
                else:
                    v.category_id = "mini21"

    for d in INITIAL_DESTINATIONS:
        if Destination.query.filter_by(destination_name=d["destination_name"]).first() is None:
            db.session.add(Destination(**d))

    db.session.commit()
