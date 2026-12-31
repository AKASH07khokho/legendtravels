from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


def utcnow():
    return datetime.now(timezone.utc)


class BusinessProfile(db.Model):
    __tablename__ = "business_profile"

    id = db.Column(db.Integer, primary_key=True)
    business_name = db.Column(db.String(150), nullable=False, default="LEGEND TRAVELS")
    tagline_en = db.Column(db.String(255), nullable=False, default="Your Journey, Our Responsibility.")
    tagline_ta = db.Column(db.String(255), nullable=False, default="உங்கள் பயணம், எங்கள் பொறுப்பு.")
    service_area = db.Column(db.String(255), nullable=False, default="Cuddalore, Tamil Nadu, India")
    default_pickup = db.Column(db.String(150), nullable=False, default="Cuddalore")
    phone = db.Column(db.String(25), nullable=False, default="6380997002")
    whatsapp = db.Column(db.String(25), nullable=False, default="916380997002")
    email = db.Column(db.String(150), nullable=True)
    updated_at = db.Column(db.DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.business_name,
            "tagline": self.tagline_en,
            "tagline_ta": self.tagline_ta,
            "service_area": self.service_area,
            "location": self.service_area,
            "default_pickup": self.default_pickup,
            "phone": self.phone,
            "whatsapp": self.whatsapp,
            "email": self.email or "",
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class PrivacySetting(db.Model):
    __tablename__ = "privacy_settings"

    id = db.Column(db.Integer, primary_key=True)
    retention_days = db.Column(db.Integer, nullable=False, default=365)
    privacy_notice_en = db.Column(
        db.Text,
        nullable=False,
        default="Customer details are used solely to process trip enquiries and bookings. Public tracking shows only booking status and route summary.",
    )
    privacy_notice_ta = db.Column(
        db.Text,
        nullable=False,
        default="வாடிக்கையாளர் விவரங்கள் பயண விசாரணைகள் மற்றும் முன்பதிவுகளைச் செயலாக்க மட்டுமே பயன்படுத்தப்படும்.",
    )
    refund_policy_note = db.Column(
        db.Text,
        nullable=False,
        default="Cancellation and refund terms are confirmed at the time of booking confirmation by the operator.",
    )
    updated_at = db.Column(db.DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "retention_days": self.retention_days,
            "privacy_notice_en": self.privacy_notice_en,
            "privacy_notice_ta": self.privacy_notice_ta,
            "refund_policy_note": self.refund_policy_note,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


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


class VehicleCategory(db.Model):
    """Stable vehicle categories: preserves van12, tempo17, mini21 IDs."""
    __tablename__ = "vehicle_categories"

    id = db.Column(db.String(40), primary_key=True)
    name_en = db.Column(db.String(150), nullable=False)
    name_ta = db.Column(db.String(150), nullable=False)
    seating_capacity = db.Column(db.Integer, nullable=False)
    rate_per_km = db.Column(db.Float, nullable=False, default=16.0)
    ac_type = db.Column(db.String(30), nullable=False, default="AC")
    luggage_capacity = db.Column(db.String(120), nullable=True)
    facilities = db.Column(db.Text, nullable=True)
    description_en = db.Column(db.Text, nullable=True)
    description_ta = db.Column(db.Text, nullable=True)
    image = db.Column(db.String(500), nullable=True)
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    sort_order = db.Column(db.Integer, nullable=False, default=1)
    updated_at = db.Column(db.DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    physical_vehicles = db.relationship("Vehicle", backref="category", lazy=True)

    def to_dict(self, include_counts=True):
        facilities_list = [f.strip() for f in (self.facilities or "").split(",") if f.strip()]
        data = {
            "id": self.id,
            "category_id": self.id,
            "name": self.name_en,
            "name_en": self.name_en,
            "name_ta": self.name_ta,
            "seating_capacity": self.seating_capacity,
            "rate_per_km": round(float(self.rate_per_km), 2),
            "ac_type": self.ac_type,
            "luggage_capacity": self.luggage_capacity or "",
            "facilities": facilities_list,
            "facilities_text": self.facilities or "",
            "description_en": self.description_en or "",
            "description_ta": self.description_ta or "",
            "image": self.image or "/images/legend-main.jpg",
            "is_active": bool(self.is_active),
            "sort_order": self.sort_order,
        }
        if include_counts:
            active_units = [v for v in self.physical_vehicles if v.is_active and v.availability != "Maintenance"]
            data["physical_fleet_count"] = len(active_units)
        return data


class Vehicle(db.Model):
    """Physical vehicle units linked to a stable VehicleCategory."""
    __tablename__ = "vehicles"

    id = db.Column(db.Integer, primary_key=True)
    category_id = db.Column(db.String(40), db.ForeignKey("vehicle_categories.id"), nullable=True, index=True)
    vehicle_name = db.Column(db.String(150), nullable=False)
    registration_number = db.Column(db.String(40), nullable=True, index=True)
    seating_capacity = db.Column(db.Integer, nullable=False)
    vehicle_type = db.Column(db.String(80), nullable=False, index=True)
    ac_type = db.Column(db.String(30), nullable=False, default="AC")
    rate_per_km = db.Column(db.Float, nullable=False, default=16.0)
    image = db.Column(db.String(500), nullable=True)
    interior_image = db.Column(db.String(500), nullable=True)
    luggage_capacity = db.Column(db.String(100), nullable=True, default="Standard Luggage Space")
    facilities = db.Column(db.Text, nullable=True, default="")
    description = db.Column(db.Text, nullable=True)
    availability = db.Column(db.String(40), nullable=False, default="Available")
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    bookings = db.relationship("Booking", foreign_keys="Booking.vehicle_id", backref="vehicle", lazy=True)
    blackouts = db.relationship("BlackoutDate", backref="vehicle", lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        facilities_list = [f.strip() for f in (self.facilities or "").split(",") if f.strip()]
        cat_rate = self.category.rate_per_km if self.category else self.rate_per_km
        return {
            "id": self.id,
            "category_id": self.category_id,
            "vehicle_name": self.vehicle_name,
            "registration_number": self.registration_number or "",
            "seating_capacity": self.seating_capacity,
            "vehicle_type": self.vehicle_type,
            "ac_type": self.ac_type,
            "rate_per_km": round(float(cat_rate if cat_rate is not None else self.rate_per_km), 2),
            "image": self.image or "/images/legend-main.jpg",
            "interior_image": self.interior_image or "/images/legend-main.jpg",
            "luggage_capacity": self.luggage_capacity or "Standard Luggage Space",
            "facilities": facilities_list,
            "facilities_text": self.facilities or "",
            "description": self.description or "",
            "availability": self.availability,
            "is_active": bool(self.is_active),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class BlackoutDate(db.Model):
    __tablename__ = "blackout_dates"

    id = db.Column(db.Integer, primary_key=True)
    vehicle_id = db.Column(db.Integer, db.ForeignKey("vehicles.id"), nullable=False, index=True)
    start_date = db.Column(db.String(30), nullable=False)
    end_date = db.Column(db.String(30), nullable=False)
    reason = db.Column(db.String(255), nullable=True)
    created_by = db.Column(db.String(80), nullable=True)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "vehicle_id": self.vehicle_id,
            "vehicle_name": self.vehicle.vehicle_name if self.vehicle else "",
            "start_date": self.start_date,
            "end_date": self.end_date,
            "reason": self.reason or "",
            "created_by": self.created_by or "",
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Booking(db.Model):
    __tablename__ = "bookings"

    id = db.Column(db.Integer, primary_key=True)
    booking_reference = db.Column(db.String(40), unique=True, nullable=False, index=True)
    idempotency_key = db.Column(db.String(120), unique=True, nullable=True, index=True)
    customer_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    customer_name = db.Column(db.String(120), nullable=False)
    customer_phone = db.Column(db.String(20), nullable=False, index=True)
    customer_email = db.Column(db.String(150), nullable=True)
    category_id = db.Column(db.String(40), db.ForeignKey("vehicle_categories.id"), nullable=True, index=True)
    vehicle_id = db.Column(db.Integer, db.ForeignKey("vehicles.id"), nullable=True, index=True)
    vehicle_type = db.Column(db.String(100), nullable=False)
    pickup_location = db.Column(db.String(255), nullable=False)
    destination = db.Column(db.String(255), nullable=False)
    travel_date = db.Column(db.String(30), nullable=False, index=True)
    return_date = db.Column(db.String(30), nullable=True)
    pickup_time = db.Column(db.String(30), nullable=True)
    passengers = db.Column(db.Integer, nullable=False, default=1)
    trip_type = db.Column(db.String(30), nullable=False, default="round_trip")

    # Distance & routing metadata
    distance_km = db.Column(db.Float, nullable=True)
    outbound_km = db.Column(db.Float, nullable=True)
    return_km = db.Column(db.Float, nullable=True)
    return_leg_method = db.Column(db.String(40), nullable=True)
    distance_source = db.Column(db.String(60), nullable=True, default="none")
    is_distance_verified = db.Column(db.Boolean, nullable=False, default=False)
    duration_text = db.Column(db.String(80), nullable=True)

    # Snapshotted pricing at submission
    rate_per_km = db.Column(db.Float, nullable=False, default=16.0)
    estimated_fare = db.Column(db.Float, nullable=True)
    quoted_rate_per_km = db.Column(db.Float, nullable=True)
    quoted_distance_km = db.Column(db.Float, nullable=True)
    quoted_estimated_fare = db.Column(db.Float, nullable=True)
    driver_allowance = db.Column(db.Float, nullable=False, default=0.0)
    other_charges = db.Column(db.Float, nullable=False, default=0.0)
    final_fare = db.Column(db.Float, nullable=True)
    price_change_reason = db.Column(db.String(255), nullable=True)
    price_approved_by = db.Column(db.String(80), nullable=True)
    price_approved_at = db.Column(db.DateTime, nullable=True)

    # Status: Pending | Confirmed | Declined | Cancelled
    requirements = db.Column(db.Text, nullable=True)
    booking_status = db.Column(db.String(30), nullable=False, default="Pending", index=True)
    admin_notes = db.Column(db.Text, nullable=True)

    # Customer cancellation request
    cancellation_requested = db.Column(db.Boolean, nullable=False, default=False)
    cancellation_reason = db.Column(db.String(255), nullable=True)
    cancellation_requested_at = db.Column(db.DateTime, nullable=True)

    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    def to_public_status(self):
        """Opaque public tracking response — NO PII (no name, phone, email, or notes)."""
        return {
            "booking_reference": self.booking_reference,
            "booking_status": self.booking_status,
            "category_id": self.category_id,
            "vehicle_type": self.vehicle_type,
            "pickup_location": self.pickup_location,
            "destination": self.destination,
            "travel_date": self.travel_date,
            "return_date": self.return_date,
            "trip_type": self.trip_type,
            "cancellation_requested": bool(self.cancellation_requested),
            "updated_status_note": "Contact operator for detailed itinerary and quotation.",
        }

    def to_dict(self):
        return {
            "id": self.id,
            "booking_reference": self.booking_reference,
            "customer_id": self.customer_id,
            "customer_name": self.customer_name,
            "customer_phone": self.customer_phone,
            "customer_email": self.customer_email,
            "category_id": self.category_id,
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
            "outbound_km": round(float(self.outbound_km), 2) if self.outbound_km is not None else None,
            "return_km": round(float(self.return_km), 2) if self.return_km is not None else None,
            "return_leg_method": self.return_leg_method,
            "distance_source": self.distance_source or "none",
            "is_distance_verified": bool(self.is_distance_verified),
            "duration_text": self.duration_text,
            "rate_per_km": round(float(self.rate_per_km), 2),
            "estimated_fare": round(float(self.estimated_fare), 2) if self.estimated_fare is not None else None,
            "quoted_rate_per_km": round(float(self.quoted_rate_per_km), 2) if self.quoted_rate_per_km is not None else None,
            "quoted_distance_km": round(float(self.quoted_distance_km), 2) if self.quoted_distance_km is not None else None,
            "quoted_estimated_fare": round(float(self.quoted_estimated_fare), 2) if self.quoted_estimated_fare is not None else None,
            "driver_allowance": round(float(self.driver_allowance), 2),
            "other_charges": round(float(self.other_charges), 2),
            "final_fare": round(float(self.final_fare), 2) if self.final_fare is not None else None,
            "price_change_reason": self.price_change_reason or "",
            "price_approved_by": self.price_approved_by or "",
            "price_approved_at": self.price_approved_at.isoformat() if self.price_approved_at else None,
            "requirements": self.requirements or "",
            "booking_status": self.booking_status,
            "admin_notes": self.admin_notes or "",
            "cancellation_requested": bool(self.cancellation_requested),
            "cancellation_reason": self.cancellation_reason or "",
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class PricingSetting(db.Model):
    __tablename__ = "pricing_settings"

    id = db.Column(db.Integer, primary_key=True)
    default_rate_per_km = db.Column(db.Float, nullable=False, default=16.0)
    driver_allowance = db.Column(db.Float, nullable=False, default=0.0)
    other_charges = db.Column(db.Float, nullable=False, default=0.0)
    round_trip_multiplier = db.Column(db.Float, nullable=False, default=2.0)
    minimum_daily_km = db.Column(db.Integer, nullable=True)
    driver_allowance_configured = db.Column(db.Boolean, nullable=False, default=False)
    toll_parking_note = db.Column(
        db.String(300),
        nullable=False,
        default="Tolls, parking, interstate permits, hill charges, and driver allowance are excluded unless explicitly configured and confirmed.",
    )
    updated_at = db.Column(db.DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "default_rate_per_km": round(float(self.default_rate_per_km), 2),
            "driver_allowance": round(float(self.driver_allowance), 2),
            "driver_allowance_configured": bool(self.driver_allowance_configured),
            "other_charges": round(float(self.other_charges), 2),
            "round_trip_multiplier": float(self.round_trip_multiplier),
            "minimum_daily_km": self.minimum_daily_km,
            "toll_parking_note": self.toll_parking_note,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class AdminUser(db.Model):
    __tablename__ = "admin_users"

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(120), nullable=False, default="Operator")
    role = db.Column(db.String(30), nullable=False, default="owner")  # owner | dispatcher | viewer
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    last_login_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "username": self.username,
            "full_name": self.full_name,
            "role": self.role,
            "is_active": bool(self.is_active),
            "last_login_at": self.last_login_at.isoformat() if self.last_login_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class AuditLog(db.Model):
    __tablename__ = "audit_logs"

    id = db.Column(db.Integer, primary_key=True)
    actor_username = db.Column(db.String(80), nullable=False, index=True)
    actor_role = db.Column(db.String(30), nullable=False)
    action = db.Column(db.String(80), nullable=False, index=True)
    entity_type = db.Column(db.String(60), nullable=False)
    entity_id = db.Column(db.String(80), nullable=True)
    summary = db.Column(db.String(300), nullable=False)
    details_json = db.Column(db.Text, nullable=True)
    ip_address = db.Column(db.String(64), nullable=True)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False, index=True)

    def to_dict(self):
        return {
            "id": self.id,
            "actor_username": self.actor_username,
            "actor_role": self.actor_role,
            "action": self.action,
            "entity_type": self.entity_type,
            "entity_id": self.entity_id,
            "summary": self.summary,
            "details_json": self.details_json,
            "ip_address": self.ip_address,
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
            "image": self.image or "/images/legend-main.jpg",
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
