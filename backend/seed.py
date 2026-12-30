from config import Config
from models import AdminUser, Destination, PricingSetting, Vehicle, db
from services.auth_service import hash_password


INITIAL_VEHICLES = [
    {
        "vehicle_name": "Force Traveller 12 Seater AC",
        "seating_capacity": 12,
        "vehicle_type": "12 Seater Tourist Van",
        "ac_type": "AC",
        "rate_per_km": 16.0,
        "image": "/images/van-12.png",
        "interior_image": "/images/bus-interior.png",
        "luggage_capacity": "10–12 Medium Bags",
        "facilities": "AC, Pushback Seats, Music System, Mobile Charging, First Aid Kit, Ample Boot Space",
        "description": "Ideal for small family pilgrimages, airport transfers, Pondicherry day trips, and corporate outings from Cuddalore.",
        "availability": "Available",
    },
    {
        "vehicle_name": "Tempo Traveller 17 Seater Luxury AC",
        "seating_capacity": 17,
        "vehicle_type": "17 Seater Tempo Traveller",
        "ac_type": "AC",
        "rate_per_km": 16.0,
        "image": "/images/tempo-17.png",
        "interior_image": "/images/bus-interior.png",
        "luggage_capacity": "15–17 Bags + Roof Carrier",
        "facilities": "AC, 2x1 Pushback Seats, LED TV, Surround Audio, USB Charging, Reading Lights, Roof Carrier",
        "description": "Our most popular choice for Sabarimala, Tirupati, Rameswaram, and hill-station group tours.",
        "availability": "Available",
    },
    {
        "vehicle_name": "Tempo Traveller 21 Seater Executive AC",
        "seating_capacity": 21,
        "vehicle_type": "21 Seater Tempo Traveller",
        "ac_type": "AC",
        "rate_per_km": 16.0,
        "image": "/images/tempo-17.png",
        "interior_image": "/images/bus-interior.png",
        "luggage_capacity": "18–20 Bags + Rear Boot",
        "facilities": "AC, Reclining Seats, LED Screen, Bluetooth Audio, Individual Charging Ports, Curtains, First Aid",
        "description": "Spacious executive seating for wedding guest transport, extended family tours, and South India temple circuits.",
        "availability": "Available",
    },
    {
        "vehicle_name": "Luxury Mini Bus 28 Seater AC",
        "seating_capacity": 28,
        "vehicle_type": "Mini Bus",
        "ac_type": "AC",
        "rate_per_km": 16.0,
        "image": "/images/mini-bus.png",
        "interior_image": "/images/bus-interior.png",
        "luggage_capacity": "Large Under-floor & Roof Luggage",
        "facilities": "Powerful AC, Air Suspension, Pushback Seats, PA System, LED TV, Charging Points, Reading Lamps",
        "description": "Built for college excursions, corporate retreats, wedding parties, and comfortable multi-day South India tours.",
        "availability": "Available",
    },
    {
        "vehicle_name": "Premium Tourist Coach Bus 45 Seater AC",
        "seating_capacity": 45,
        "vehicle_type": "Tourist Bus",
        "ac_type": "AC",
        "rate_per_km": 16.0,
        "image": "/images/hero-bus.png",
        "interior_image": "/images/bus-interior.png",
        "luggage_capacity": "Full Under-Chassis Luggage Bays",
        "facilities": "Central AC, Air Suspension, Plush Pushback Seats, Dual LED TV, Mic System, Charging Points, Ice Box, Emergency Exit",
        "description": "Flagship luxury tourist coach for large pilgrimages, industrial visits, marriage functions, and interstate journeys.",
        "availability": "Available",
    },
]

INITIAL_DESTINATIONS = [
    {
        "destination_name": "Chennai",
        "state": "Tamil Nadu",
        "description": "Airport transfers, IT corridors, Marina Beach, temples, and shopping trips from Cuddalore.",
        "image": "/images/hero-bus.png",
        "is_popular": True,
    },
    {
        "destination_name": "Pondicherry",
        "state": "Puducherry",
        "description": "Quick scenic coastal rides to White Town, Promenade Beach, Auroville, and heritage cafés.",
        "image": "/images/van-12.png",
        "is_popular": True,
    },
    {
        "destination_name": "Tirupati",
        "state": "Andhra Pradesh",
        "description": "Comfortable overnight and round-trip pilgrimage packages to Sri Venkateswara Temple, Tirumala.",
        "image": "/images/tempo-17.png",
        "is_popular": True,
    },
    {
        "destination_name": "Rameswaram",
        "state": "Tamil Nadu",
        "description": "Sacred coastal island journey across Pamban Bridge to Ramanathaswamy Temple & Dhanushkodi.",
        "image": "/images/mini-bus.png",
        "is_popular": True,
    },
    {
        "destination_name": "Madurai",
        "state": "Tamil Nadu",
        "description": "Temple city tours featuring Meenakshi Amman Temple, Thirumalai Nayakkar Mahal, and local cuisine.",
        "image": "/images/hero-bus.png",
        "is_popular": True,
    },
    {
        "destination_name": "Kodaikanal",
        "state": "Tamil Nadu",
        "description": "Princess of Hill Stations — misty lakes, pine forests, viewpoints, and relaxing family retreats.",
        "image": "/images/tempo-17.png",
        "is_popular": True,
    },
    {
        "destination_name": "Ooty",
        "state": "Tamil Nadu",
        "description": "Nilgiris hill-station adventure with Botanical Gardens, Ooty Lake, Coonoor, and tea estates.",
        "image": "/images/mini-bus.png",
        "is_popular": True,
    },
    {
        "destination_name": "Sabarimala",
        "state": "Kerala",
        "description": "Trusted pilgrimage coaches and vans for Ayyappa devotees with experienced hill drivers.",
        "image": "/images/hero-bus.png",
        "is_popular": True,
    },
    {
        "destination_name": "Bangalore",
        "state": "Karnataka",
        "description": "Group corporate trips, family visits, weddings, and weekend getaways to Bengaluru.",
        "image": "/images/van-12.png",
        "is_popular": True,
    },
    {
        "destination_name": "Kerala",
        "state": "Kerala",
        "description": "Multi-day backwater, Munnar, Alleppey, Wayanad, and Guruvayur tourist bus packages.",
        "image": "/images/hero-bus.png",
        "is_popular": True,
    },
]


def seed_database():
    """Idempotently seed default pricing, admin account, vehicles, and popular destinations."""
    if PricingSetting.query.count() == 0:
        db.session.add(
            PricingSetting(
                default_rate_per_km=Config.DEFAULT_RATE_PER_KM,
                driver_allowance=500.0,
                other_charges=0.0,
                round_trip_multiplier=2.0,
                toll_parking_note="Toll, parking, interstate permit & hills charges (if applicable) are billed separately at actuals.",
            )
        )

    if AdminUser.query.filter_by(username=Config.ADMIN_USERNAME).first() is None:
        db.session.add(
            AdminUser(
                username=Config.ADMIN_USERNAME,
                password_hash=hash_password(Config.ADMIN_PASSWORD),
                full_name="LEGEND TRAVELS Admin",
            )
        )

    if Vehicle.query.count() == 0:
        for v in INITIAL_VEHICLES:
            db.session.add(Vehicle(**v))

    for d in INITIAL_DESTINATIONS:
        if Destination.query.filter_by(destination_name=d["destination_name"]).first() is None:
            db.session.add(Destination(**d))

    db.session.commit()
