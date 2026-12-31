import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent

load_dotenv(ROOT_DIR / ".env")
load_dotenv(BASE_DIR / ".env")

DB_DIR = BASE_DIR / "database"
DB_DIR.mkdir(parents=True, exist_ok=True)

UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def _default_sqlite_uri() -> str:
    return f"sqlite:///{(DB_DIR / 'legend_travels.db').as_posix()}"


class Config:
    # No hardcoded weak secrets in production: prefer env var, otherwise random per-process key
    SECRET_KEY = os.getenv("SECRET_KEY") or secrets.token_hex(32)
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY") or SECRET_KEY
    JWT_EXPIRY_HOURS = int(os.getenv("JWT_EXPIRY_HOURS", "12"))

    # Use PostgreSQL via DATABASE_URL in production; SQLite fallback for local development
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", _default_sqlite_uri())
    if SQLALCHEMY_DATABASE_URI.startswith("postgres://"):
        SQLALCHEMY_DATABASE_URI = SQLALCHEMY_DATABASE_URI.replace("postgres://", "postgresql://", 1)
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    MAX_CONTENT_LENGTH = 5 * 1024 * 1024  # 5 MB uploads
    UPLOAD_FOLDER = str(UPLOAD_DIR)
    ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}

    # Configurable routing provider: "auto" | "google" | "osrm" | "none"
    ROUTING_PROVIDER = os.getenv("ROUTING_PROVIDER", "auto").strip().lower()
    GOOGLE_MAPS_API_KEY = os.getenv("GOOGLE_MAPS_API_KEY", "").strip()

    CORS_ORIGINS = [
        o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()
    ]

    BUSINESS_TZ = "Asia/Kolkata"

    # Rate limit for opaque public tracking lookup
    TRACK_RATE_LIMIT = int(os.getenv("TRACK_RATE_LIMIT", "20"))
    TRACK_RATE_WINDOW_SEC = int(os.getenv("TRACK_RATE_WINDOW_SEC", "60"))

    # Business profile seed defaults (stored & edited in DB once imported)
    DEFAULT_BUSINESS_NAME = "LEGEND TRAVELS"
    DEFAULT_TAGLINE = "Your Journey, Our Responsibility."
    DEFAULT_LOCATION = "Cuddalore, Tamil Nadu, India"
    DEFAULT_PICKUP = "Cuddalore"
    DEFAULT_PHONE = "6380997002"
    DEFAULT_WHATSAPP = "916380997002"
    DEFAULT_RATE_PER_KM = float(os.getenv("DEFAULT_RATE_PER_KM", "16"))
