from datetime import datetime, timezone
import re
from flask import Blueprint, g, jsonify, request
from models import AdminUser, User, db
from services.audit_service import record_audit
from services.auth_service import (
    create_token,
    hash_password,
    require_admin,
    require_customer,
    verify_password,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
INDIAN_MOBILE_RE = re.compile(r"^[6-9]\d{9}$")


def _clean_mobile(raw: str) -> str:
    digits = re.sub(r"\D", "", str(raw or ""))
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    elif len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    return digits


@auth_bp.route("/register", methods=["POST"])
def register_customer():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    phone = _clean_mobile(data.get("phone", ""))
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if len(name) < 2:
        return jsonify({"success": False, "error": "Please enter your full name."}), 400
    if not INDIAN_MOBILE_RE.match(phone):
        return jsonify({"success": False, "error": "Please enter a valid 10-digit Indian mobile number."}), 400
    if not EMAIL_RE.match(email):
        return jsonify({"success": False, "error": "Please enter a valid email address."}), 400
    if len(password) < 8:
        return jsonify({"success": False, "error": "Password must be at least 8 characters."}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"success": False, "error": "An account with this email already exists."}), 409

    user = User(name=name, phone=phone, email=email, password_hash=hash_password(password))
    db.session.add(user)
    db.session.commit()

    token = create_token(user.id, "customer", {"email": user.email, "name": user.name})
    return jsonify({"success": True, "token": token, "user": user.to_dict()}), 201


@auth_bp.route("/login", methods=["POST"])
def login_customer():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    user = User.query.filter_by(email=email).first()
    if not user or not verify_password(user.password_hash, password):
        return jsonify({"success": False, "error": "Invalid email or password."}), 401

    token = create_token(user.id, "customer", {"email": user.email, "name": user.name})
    return jsonify({"success": True, "token": token, "user": user.to_dict()})


@auth_bp.route("/me", methods=["GET"])
@require_customer
def get_customer_profile():
    return jsonify({"success": True, "user": g.current_user.to_dict()})


@auth_bp.route("/me", methods=["PUT"])
@require_customer
def update_customer_profile():
    data = request.get_json(silent=True) or {}
    user = g.current_user
    if "name" in data:
        name = str(data["name"]).strip()
        if len(name) < 2:
            return jsonify({"success": False, "error": "Name must be at least 2 characters."}), 400
        user.name = name
    if "phone" in data:
        phone = _clean_mobile(data["phone"])
        if not INDIAN_MOBILE_RE.match(phone):
            return jsonify({"success": False, "error": "Please enter a valid 10-digit Indian mobile number."}), 400
        user.phone = phone
    db.session.commit()
    return jsonify({"success": True, "user": user.to_dict()})


@auth_bp.route("/admin/login", methods=["POST"])
def login_admin():
    data = request.get_json(silent=True) or {}
    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))

    if not username or not password:
        return jsonify({"success": False, "error": "Username and password are required."}), 400

    admin = AdminUser.query.filter_by(username=username).first()
    if not admin or not admin.is_active or not verify_password(admin.password_hash, password):
        return jsonify({"success": False, "error": "Invalid operator credentials."}), 401

    admin.last_login_at = datetime.now(timezone.utc)
    db.session.commit()

    token = create_token(admin.id, "admin", {"username": admin.username, "op_role": admin.role})
    record_audit(admin, "OPERATOR_LOGIN", "admin_user", admin.id, f"Operator {admin.username} signed in")
    return jsonify({"success": True, "token": token, "admin": admin.to_dict()})


@auth_bp.route("/admin/me", methods=["GET"])
@require_admin
def get_admin_profile():
    return jsonify({"success": True, "admin": g.current_admin.to_dict()})
