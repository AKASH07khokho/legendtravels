# LEGEND TRAVELS v2 — Operator Guide, Deployment & Change Log

> **Branch**: `feat/v2-rebuild` (separate from `main`; not deployed)  
> **Default theme**: Forest Green (`#143627`), Cream (`#FAF6EC`), Citrus (`#D9F25A`)  
> **Languages**: English (`en`) & Tamil (`ta` — தமிழ்)

---

## 1. Security: No Default Passwords

Operator accounts are **never** seeded with hardcoded or default passwords. Create your individual operator accounts via CLI:

```powershell
cd backend
python scripts/create_operator.py --username akash --full-name "Akash" --role owner
```

Supported server-enforced roles:
- **`owner`** — Full access (fleet, rates, bookings, blackouts, business profile, privacy settings, audit logs)
- **`dispatcher`** — Manage bookings, confirmations, categories, vehicles, and blackouts
- **`viewer`** — Read-only dashboard & audit log access (`403` on mutations)

Every login, rate change, category edit, blackout change, booking update, and price approval is recorded in the `audit_logs` table.

---

## 2. Database, Migrations & Rollback

### Local Development (SQLite)
```powershell
cd backend
python scripts/migrate.py
```

### Repeatable Settings Import
Copy `backend/settings.example.json` to `backend/settings.json`, customize values, and import:
```powershell
python scripts/import_settings.py settings.json
# Use --force ONLY if you intentionally want to overwrite operator-edited DB rates:
python scripts/import_settings.py settings.json --force
```

### Production (PostgreSQL)
Set `DATABASE_URL=postgresql://user:pass@host:5432/legend_travels` in your server environment:
1. Run explicit SQL schema: `psql "$DATABASE_URL" -f backend/migrations/001_v2_schema.sql`
2. Run column backfill & idempotent seed: `python backend/scripts/migrate.py`
3. Start with Gunicorn: `gunicorn app:app --bind 0.0.0.0:$PORT --workers 2`

### Backups & Recovery
- **PostgreSQL backup**: `pg_dump "$DATABASE_URL" > legend_travels_backup_$(date +%F).sql`
- **PostgreSQL restore**: `psql "$DATABASE_URL" < legend_travels_backup_YYYY-MM-DD.sql`
- **SQLite backup**: `Copy-Item backend\database\legend_travels.db backend\database\legend_travels.bak.db`
- **Rollback SQL**: See `backend/migrations/rollback_001_v2.sql` (always back up before rolling back).

**Never publish `.db` files, `.env` files, or private keys to GitHub or static hosting.**

---

## 3. Separate Frontend & Backend Hosting

- **Backend (Python Flask + PostgreSQL)**: Host `backend/` on Render, Railway, or a VPS with env vars:
  - `DATABASE_URL`
  - `SECRET_KEY` (long random hex)
  - `JWT_SECRET_KEY` (long random hex)
  - `ROUTING_PROVIDER` (`auto` | `google` | `osrm` | `none`)
  - `GOOGLE_MAPS_API_KEY` (optional, kept strictly server-side)
  - `CORS_ORIGINS` (your frontend origin)
- **Frontend (React + Vite static build)**: Host `frontend/dist/` on GitHub Pages, Netlify, or Cloudflare Pages with `VITE_API_URL=https://your-backend-host`.

---

## 4. Business Decisions Requiring Operator Confirmation

Please review and confirm these placeholders inside the database / operator dashboard before going live:

1. **Physical fleet counts & registration numbers**:
   - `van12` (12-Seater Tourist Van) — currently seeded with 1 placeholder unit (`Confirm Reg #`)
   - `tempo17` (17-Seater Tempo Traveller) — currently seeded with 1 placeholder unit (`Confirm Reg #`)
   - `mini21` (21-Seater Mini Bus) — seeded with `TN-31-DYS204`
2. **Minimum daily kilometres**: Currently `NULL` (not enforced until configured by operator in `pricing_settings.minimum_daily_km`).
3. **Driver allowance**: Currently `0` with `driver_allowance_configured = false` (explicitly shown as excluded until configured).
4. **Cancellation & refund terms**: Currently stored as a generic notice in `privacy_settings.refund_policy_note` — replace with your exact policy.
5. **Luggage capacity & facilities**: Confirm exact per-vehicle details in `vehicle_categories` and `vehicles`.
6. **Customer testimonials**: Fabricated testimonials were **removed** per prompt requirements — only add genuine customer reviews with permission.

---

## 5. Change Log (`feat/v2-rebuild`)

- **Database & Models (`backend/models.py`, `backend/migrations/`)**:
  - Added `business_profile`, `privacy_settings`, `vehicle_categories` (`van12`, `tempo17`, `mini21`), `blackout_dates`, and `audit_logs`.
  - Extended `bookings` with `category_id`, `idempotency_key`, distance provenance (`distance_source`, `is_distance_verified`, `outbound_km`, `return_km`, `return_leg_method`), price snapshot & approval fields, and customer cancellation request fields.
  - Added `admin_users.role` (`owner`, `dispatcher`, `viewer`) and removed default admin passwords.
- **API & Concurrency (`backend/routes/`, `backend/services/`)**:
  - Added `GET/PUT /api/categories` (stable IDs, rate sync across physical units).
  - Enforced transactional physical vehicle availability locks (`BEGIN IMMEDIATE` on SQLite / `pg_advisory_xact_lock` on PostgreSQL) preventing concurrent overlapping confirmations.
  - Added rate-limited opaque tracking (`GET /api/bookings/track/<ref>`) returning status summary only (zero PII).
  - Added `POST /api/bookings/<id>/request-cancellation` with strict customer ownership check.
  - Added `POST /api/distance/estimate-manual` for unverified manual distance fallback during routing outages.
  - Added Indian mobile (`^[6-9]\d{9}$`), distinct endpoint, past IST date, return date, and passenger capacity validations.
  - Added RBAC enforcement, `audit_logs`, blackout management, and business/privacy profile endpoints.
- **Frontend (`frontend/src/`)**:
  - Re-themed to **Forest Green, Cream & Citrus** with custom inline SVG **`IllustratedVan`** and accessible `:focus-visible` outlines.
  - Added **English & Tamil (தமிழ்)** toggle (`LanguageContext`).
  - Carried stable `category_id` (`van12`, `tempo17`, `mini21`) across cards, deep links, calculator, and enquiry submission.
  - Removed hardcoded rates on cards and removed fabricated testimonials.
  - Added route-change distance reset, manual unverified distance mode, enquiry-without-quote fallback, and idempotency keys.
- **Automated Tests (`backend/tests/test_v2.py`)**:
  - **12 / 12 passed** (`pytest tests/test_v2.py -v`).

---

## 6. Executed Tests & Remaining Gaps

### Executed & Passed
- `python scripts/migrate.py` — non-destructively upgraded existing `legend_travels.db` with zero data loss.
- `python -m pytest tests/test_v2.py -v` — **12 passed**:
  - Stable category IDs (`van12`, `tempo17`, `mini21`) & `350 km × ₹16 = ₹5,600` one-way / `₹11,200` return
  - `22` passengers rejected on `mini21` (`400`)
  - Indian mobile, same endpoint, past IST date, and return date validation (`400`)
  - Rate change updates categories, business summary, and fare estimates
  - Idempotent retry prevents duplicate booking creation
  - Overlapping confirmation blocked (`409`); cancelling releases capacity for subsequent confirmation
  - Concurrent overlapping confirmations (`ThreadPoolExecutor`) return strictly `[200, 409]`
  - Unauthenticated operator requests return `401`; `viewer` mutation returns `403`
  - Missing routing credentials handled gracefully (`502` with manual/no-quote flags)
  - Public tracking lookup strips PII and enforces rate limit (`429`)
  - Customer ownership check on cancellation requests (`403` for non-owner) & required price-change approval (`400` without approval/reason)
  - Empty fleet handled gracefully
- `npm run build` — verified production bundle builds with 0 errors.

### Remaining Gaps (Honest Disclosure)
- **Automated browser E2E tests** (Playwright/Cypress at 360px, 768px, 1440px, slow network throttling, refresh retention) were not installed or executed in this session.
- **PostgreSQL live integration test** was not executed locally (no PostgreSQL instance running here); SQL schema and `pg_advisory_xact_lock` path are implemented and ready for staging verification.
- **Production deployment** was intentionally skipped per instructions (`Do not deploy or send messages`).
- SQLAlchemy 2.0 `Query.get()` deprecation warnings appear in pytest output (harmless in SQLAlchemy 2.0.36; can be migrated to `db.session.get()` in a follow-up cleanup).
- `mobile/` app continues using existing API endpoints and was not redesigned for forest/cream/citrus in this pass.
