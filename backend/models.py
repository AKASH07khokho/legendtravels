from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


def utcnow():
    return datetime.now(timezone.utc)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    phone = db.Column(db.String(20), nullable=False, index=True)
    email = db.Column(db.String(150), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    bookings = db.relationship("Booking", backref="customer", lazy=True)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "phone": self.phone,
            "email": self.email,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Vehicle(db.Model):
    __tablename__ = "vehicles"

    id = db.Column(db.Integer, primary_key=True)
    vehicle_name = db.Column(db.String(150), nullable=False)
    seating_capacity = db.Column(db.Integer, nullable=False)
    vehicle_type = db.Column(db.String(80), nullable=False, index=True)
    ac_type = db.Column(db.String(30), nullable=False, default="AC")
    rate_per_km = db.Column(db.Float, nullable=False, default=16.0)
    image = db.Column(db.String(500), nullable=True)
    interior_image = db.Column(db.String(500), nullable=True)
    luggage_capacity = db.Column(db.String(100), nullable=True, default="Standard Luggage Space")
    facilities = db.Column(db.Text, nullable=True, default="Pushback Seats, Music System, AC, Charging Points")
    description = db.Column(db.Text, nullable=True)
    availability = db.Column(db.String(40), nullable=False, default="Available")
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    bookings = db.relationship("Booking", backref="vehicle", lazy=True)

    def to_dict(self):
        facilities_list = [f.strip() for f in (self.facilities or "").split(",") if f.strip()]
        return {
            "id": self.id,
            "vehicle_name": self.vehicle_name,
            "seating_capacity": self.seating_capacity,
            "vehicle_type": self.vehicle_type,
            "ac_type": self.ac_type,
            "rate_per_km": round(float(self.rate_per_km), 2),
            "image": self.image or "/images/hero-bus.png",
            "interior_image": self.interior_image or "/images/bus-interior.png",
            "luggage_capacity": self.luggage_capacity or "Standard Luggage Space",
            "facilities": facilities_list,
            "facilities_text": self.facilities or "",
            "description": self.description or "",
            "availability": self.availability,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Booking(db.Model):
    __tablename__ = "bookings"

    id = db.Column(db.Integer, primary_key=True)
    booking_reference = db.Column(db.String(40), unique=True, nullable=False, index=True)
    customer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    customer_name = db.Column(db.String(120), nullable=False)
    customer_phone = db.Column(db.String(20), nullable=False, index=True)
    customer_email = db.Column(db.String(150), nullable=True)
    vehicle_id = db.Column(db.Integer, db.ForeignKey("vehicles.id"), nullable=True)
    vehicle_type = db.Column(db.String(100), nullable=False)
    pickup_location = db.Column(db.String(255), nullable=False)
    destination = db.Column(db.String(255), nullable=False)
    travel_date = db.Column(db.String(30), nullable=False)
    return_date = db.Column(db.String(30), nullable=True)
    pickup_time = db.Column(db.String(30), nullable=True)
    passengers = db.Column(db.Integer, nullable=False, default=1)
    trip_type = db.Column(db.String(30), nullable=False, default="round_trip")
    distance_km = db.Column(db.Float, nullable=True)
    duration_text = db.Column(db.String(80), nullable=True)
    rate_per_km = db.Column(db.Float, nullable=False, default=16.0)
    estimated_fare = db.Column(db.Float, nullable=True)
    driver_allowance = db.Column(db.Float, nullable=False, default=0.0)
    other_charges = db.Column(db.Float, nullable=False, default=0.0)
    final_fare = db.Column(db.Float, nullable=True)
    requirements = db.Column(db.Text, nullable=True)
    booking_status = db.Column(db.String(30), nullable=False, default="pending", index=True)
    admin_notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "booking_reference": self.booking_reference,
            "customer_id": self.customer_id,
            "customer_name": self.customer_name,
            "customer_phone": self.customer_phone,
            "customer_email": self.customer_email,
            "vehicle_id": self.vehicle_id,
            "vehicle_name": self.vehicle.vehicle_name if self.vehicle else self.vehicle_type,
            "vehicle_type": self.vehicle_type,
            "pickup_location": self.pickup_location,
            "destination": self.destination,
            "travel_date": self.travel_date,
            "return_date": self.return_date,
            "pickup_time": self.pickup_time,
            "passengers": self.passengers,
            "trip_type": self.trip_type,
            "distance_km": round(float(self.distance_km), 2) if self.distance_km is not None else None,
            "duration_text": self.duration_text,
            "rate_per_km": round(float(self.rate_per_km), 2),
            "estimated_fare": round(float(self.estimated_fare), 2) if self.estimated_fare is not None else None,
            "driver_allowance": round(float(self.driver_allowance), 2),
            "other_charges": round(float(self.other_charges), 2),
            "final_fare": round(float(self.final_fare), 2) if self.final_fare is not None else None,
            "requirements": self.requirements or "",
            "booking_status": self.booking_status,
            "admin_notes": self.admin_notes or "",
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class PricingSetting(db.Model):
    __tablename__ = "pricing_settings"

    id = db.Column(db.Integer, primary_key=True)
    default_rate_per_km = db.Column(db.Float, nullable=False, default=16.0)
    driver_allowance = db.Column(db.Float, nullable=False, default=500.0)
    other_charges = db.Column(db.Float, nullable=False, default=0.0)
    round_trip_multiplier = db.Column(db.Float, nullable=False, default=2.0)
    toll_parking_note = db.Column(
        db.String(255),
        nullable=False,
        default="Toll, parking, interstate permit & hills charges (if applicable) are billed separately at actuals.",
    )
    updated_at = db.Column(db.DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "default_rate_per_km": round(float(self.default_rate_per_km), 2),
            "driver_allowance": round(float(self.driver_allowance), 2),
            "other_charges": round(float(self.other_charges), 2),
            "round_trip_multiplier": float(self.round_trip_multiplier),
            "toll_parking_note": self.toll_parking_note,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class AdminUser(db.Model):
    __tablename__ = "admin_users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(120), nullable=False, default="LEGEND TRAVELS Admin")
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "username": self.username,
            "full_name": self.full_name,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Destination(db.Model):
    __tablename__ = "destinations"

    id = db.Column(db.Integer, primary_key=True)
    destination_name = db.Column(db.String(150), nullable=False, unique=True)
    state = db.Column(db.String(80), nullable=True, default="Tamil Nadu")
    description = db.Column(db.Text, nullable=True)
    image = db.Column(db.String(500), nullable=True)
    is_popular = db.Column(db.Boolean, default=True, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "destination_name": self.destination_name,
            "state": self.state or "",
            "description": self.description or "",
            "image": self.image or "/images/hero-bus.png",
            "is_popular": bool(self.is_popular),
        }


class ContactMessage(db.Model):
    __tablename__ = "contact_messages"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    phone = db.Column(db.String(20), nullable=False, index=True)
    email = db.Column(db.String(150), nullable=True)
    subject = db.Column(db.String(200), nullable=True, default="General Enquiry")
    message = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(30), nullable=False, default="new")
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "phone": self.phone,
            "email": self.email or "",
            "subject": self.subject or "General Enquiry",
            "message": self.message,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
