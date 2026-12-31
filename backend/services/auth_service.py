from datetime import datetime, timedelta, timezone
from functools import wraps
import jwt
from flask import current_app, g, jsonify, request
from werkzeug.security import check_password_hash, generate_password_hash
from models import AdminUser, User


def hash_password(password: str) -> str:
    return generate_password_hash(password)


def verify_password(password_hash: str, password: str) -> bool:
    return check_password_hash(password_hash, password)


def create_token(subject_id: int, role: str, extra: dict | None = None) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(subject_id),
        "role": role,
        "iat": now,
        "exp": now + timedelta(hours=current_app.config["JWT_EXPIRY_HOURS"]),
    }
    if extra:
        payload.update(extra)
    return jwt.encode(payload, current_app.config["JWT_SECRET_KEY"], algorithm="HS256")


def decode_token(token: str) -> dict | None:
    try:
        return jwt.decode(token, current_app.config["JWT_SECRET_KEY"], algorithms=["HS256"])
    except jwt.PyJWTError:
        return None


def _extract_bearer_token() -> str | None:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        return auth_header.split(" ", 1)[1].strip()
    return None


def get_optional_customer() -> User | None:
    token = _extract_bearer_token()
    if not token:
        return None
    payload = decode_token(token)
    if not payload or payload.get("role") != "customer":
        return None
    try:
        return User.query.get(int(payload["sub"]))
    except (KeyError, ValueError, TypeError):
        return None


def require_customer(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        token = _extract_bearer_token()
        if not token:
            return jsonify({"success": False, "error": "Authentication required."}), 401
        payload = decode_token(token)
        if not payload or payload.get("role") != "customer":
            return jsonify({"success": False, "error": "Invalid or expired customer session."}), 401
        user = User.query.get(int(payload["sub"]))
        if not user:
            return jsonify({"success": False, "error": "Customer account not found."}), 401
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def require_admin(fn):
    """Any authenticated active operator account (owner, dispatcher, viewer)."""
    return require_roles("owner", "dispatcher", "viewer")(fn)


def require_roles(*allowed_roles):
    """Server-enforced RBAC decorator for operator endpoints."""
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            token = _extract_bearer_token()
            if not token:
                return jsonify({"success": False, "error": "Operator authentication required."}), 401
            payload = decode_token(token)
            if not payload or payload.get("role") != "admin":
                return jsonify({"success": False, "error": "Operator access denied or session expired."}), 403
            admin = AdminUser.query.get(int(payload["sub"]))
            if not admin or not admin.is_active:
                return jsonify({"success": False, "error": "Operator account inactive or not found."}), 401
            if admin.role not in allowed_roles:
                return jsonify({
                    "success": False,
                    "error": f"Forbidden: requires role {', '.join(allowed_roles)}. Your role is '{admin.role}'.",
                }), 403
            g.current_admin = admin
            return fn(*args, **kwargs)

        return wrapper

    return decorator
