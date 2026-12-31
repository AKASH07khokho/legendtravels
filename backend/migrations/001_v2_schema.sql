-- LEGEND TRAVELS v2 — PostgreSQL-compatible schema migration (001_v2_schema.sql)
-- Also applied safely on SQLite via backend/scripts/migrate.py.

CREATE TABLE IF NOT EXISTS business_profile (
    id SERIAL PRIMARY KEY,
    business_name VARCHAR(150) NOT NULL DEFAULT 'LEGEND TRAVELS',
    tagline_en VARCHAR(255) NOT NULL DEFAULT 'Your Journey, Our Responsibility.',
    tagline_ta VARCHAR(255) NOT NULL DEFAULT 'உங்கள் பயணம், எங்கள் பொறுப்பு.',
    service_area VARCHAR(255) NOT NULL DEFAULT 'Cuddalore, Tamil Nadu, India',
    default_pickup VARCHAR(150) NOT NULL DEFAULT 'Cuddalore',
    phone VARCHAR(25) NOT NULL DEFAULT '6380997002',
    whatsapp VARCHAR(25) NOT NULL DEFAULT '916380997002',
    email VARCHAR(150),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS privacy_settings (
    id SERIAL PRIMARY KEY,
    retention_days INTEGER NOT NULL DEFAULT 365,
    privacy_notice_en TEXT NOT NULL,
    privacy_notice_ta TEXT NOT NULL,
    refund_policy_note TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicle_categories (
    id VARCHAR(40) PRIMARY KEY, -- Preserved stable IDs: van12, tempo17, mini21
    name_en VARCHAR(150) NOT NULL,
    name_ta VARCHAR(150) NOT NULL,
    seating_capacity INTEGER NOT NULL,
    rate_per_km DOUBLE PRECISION NOT NULL DEFAULT 16.0,
    ac_type VARCHAR(30) NOT NULL DEFAULT 'AC',
    luggage_capacity VARCHAR(120),
    facilities TEXT,
    description_en TEXT,
    description_ta TEXT,
    image VARCHAR(500),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 1,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicles (
    id SERIAL PRIMARY KEY,
    category_id VARCHAR(40) REFERENCES vehicle_categories(id),
    vehicle_name VARCHAR(150) NOT NULL,
    registration_number VARCHAR(40),
    seating_capacity INTEGER NOT NULL,
    vehicle_type VARCHAR(80) NOT NULL,
    ac_type VARCHAR(30) NOT NULL DEFAULT 'AC',
    rate_per_km DOUBLE PRECISION NOT NULL DEFAULT 16.0,
    image VARCHAR(500),
    interior_image VARCHAR(500),
    luggage_capacity VARCHAR(100),
    facilities TEXT,
    description TEXT,
    availability VARCHAR(40) NOT NULL DEFAULT 'Available',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS blackout_dates (
    id SERIAL PRIMARY KEY,
    vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    start_date VARCHAR(30) NOT NULL,
    end_date VARCHAR(30) NOT NULL,
    reason VARCHAR(255),
    created_by VARCHAR(80),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    actor_username VARCHAR(80) NOT NULL,
    actor_role VARCHAR(30) NOT NULL,
    action VARCHAR(80) NOT NULL,
    entity_type VARCHAR(60) NOT NULL,
    entity_id VARCHAR(80),
    summary VARCHAR(300) NOT NULL,
    details_json TEXT,
    ip_address VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- NOTE: Existing bookings/users/admin_users/pricing_settings/destinations/contact_messages
-- columns are safely added via backend/scripts/migrate.py without dropping data.
