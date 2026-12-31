-- ROLLBACK INSTRUCTIONS for 001_v2_schema.sql
-- WARNING: Take a full database backup before running any rollback!
-- PostgreSQL: pg_dump "$DATABASE_URL" > backup_before_rollback.sql
-- SQLite:     cp backend/database/legend_travels.db backend/database/legend_travels.bak.db

DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS blackout_dates;
DROP TABLE IF EXISTS privacy_settings;
DROP TABLE IF EXISTS business_profile;

-- Note: Preserve vehicle_categories and bookings columns during rollback
-- if customer enquiries reference van12/tempo17/mini21.
-- To fully remove v2 tables on a clean staging DB only:
-- DROP TABLE IF EXISTS vehicle_categories;
