"""
Repeatable importer: loads settings.json (or settings.example.json) into the database.
Preserves operator-edited rates unless --force is supplied.

Usage:
  cd backend
  python scripts/import_settings.py settings.example.json
  python scripts/import_settings.py settings.json --force
"""
import argparse
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import create_app
from models import BusinessProfile, PricingSetting, VehicleCategory, db


def import_settings(json_path: Path, force: bool = False):
    payload = json.loads(json_path.read_text(encoding="utf-8"))
    app = create_app()
    with app.app_context():
        b = payload.get("business") or {}
        if b:
            prof = BusinessProfile.query.first()
            if not prof:
                prof = BusinessProfile()
                db.session.add(prof)
            if force or not prof.id:
                for key, col in (
                    ("name", "business_name"),
                    ("tagline_en", "tagline_en"),
                    ("tagline_ta", "tagline_ta"),
                    ("service_area", "service_area"),
                    ("default_pickup", "default_pickup"),
                    ("phone", "phone"),
                    ("whatsapp", "whatsapp"),
                    ("email", "email"),
                ):
                    if key in b:
                        setattr(prof, col, b[key])

        p = payload.get("pricing") or {}
        if p:
            ps = PricingSetting.query.first()
            if not ps:
                ps = PricingSetting()
                db.session.add(ps)
            if force or not ps.id:
                for key in (
                    "default_rate_per_km",
                    "driver_allowance",
                    "driver_allowance_configured",
                    "other_charges",
                    "round_trip_multiplier",
                    "minimum_daily_km",
                ):
                    if key in p:
                        setattr(ps, key, p[key])

        for c in payload.get("categories") or []:
            cid = str(c.get("id", "")).strip()
            if not cid:
                continue
            existing = VehicleCategory.query.get(cid)
            if not existing:
                db.session.add(
                    VehicleCategory(
                        id=cid,
                        name_en=c.get("name_en", cid),
                        name_ta=c.get("name_ta", c.get("name_en", cid)),
                        seating_capacity=int(c.get("seating_capacity", 12)),
                        rate_per_km=float(c.get("rate_per_km", 16.0)),
                        ac_type=c.get("ac_type", "AC"),
                        is_active=bool(c.get("is_active", True)),
                    )
                )
            elif force:
                if "rate_per_km" in c:
                    existing.rate_per_km = float(c["rate_per_km"])
                if "seating_capacity" in c:
                    existing.seating_capacity = int(c["seating_capacity"])
                if "name_en" in c:
                    existing.name_en = c["name_en"]
                if "name_ta" in c:
                    existing.name_ta = c["name_ta"]
                if "is_active" in c:
                    existing.is_active = bool(c["is_active"])

        db.session.commit()
        print(f"[IMPORT] Imported settings from {json_path} (force={force}).")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("path", help="Path to settings JSON file")
    parser.add_argument("--force", action="store_true", help="Overwrite existing operator-edited rates")
    args = parser.parse_args()
    import_settings(Path(args.path), force=args.force)
