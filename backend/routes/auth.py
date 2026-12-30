import re
from flask import Blueprint, g, jsonify, request
from models import AdminUser, User, db
from services.auth_service import (
    create_token,
    hash_password,
    require_admin,
    require_customer,
    verify_password,
)

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


@auth_bp.route("/register", methods=["POST"])
def register_customer():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    phone = re.sub(r"[^\d+]", "", str(data.get("phone", "")).strip())
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if len(name) < 2:
        return jsonify({"success": False, "error": "Please enter your full name."}), 400
    if len(phone) < 10:
        return jsonify({"success": False, "error": "Please enter a valid 10-digit mobile number."}), 400
    if not EMAIL_RE.match(email):
        return jsonify({"success": False, "error": "Please enter a valid email address."}), 400
    if len(password) < 6:
        return jsonify({"success": False, "error": "Password must be at least 6 characters."}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"success": False, "error": "An account with this email already exists."}), 409

    user = User(
        name=name,
        phone=phone,
        email=email,
        password_hash=hash_password(password),
    )
    db.session.add(user)
    db.session.commit()

    token = create_token(user.id, "customer", {"email": user.email, "name": user.name})
    return jsonify({"success": True, "token": token, "user": user.to_dict()}), 201


@auth_bp.route("/login", methods=["POST"])
def login_customer():
    data = request.get_json(silent=True) or {}
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))

    if not email or not password:
        return jsonify({"success": False, "error": "Email and password are required."}), 400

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
        phone = re.sub(r"[^\d+]", "", str(data["phone"]).strip())
        if len(phone) < 10:
            return jsonify({"success": False, "error": "Please enter a valid mobile number."}), 400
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
    if not admin or not verify_password(admin.password_hash, password):
        return jsonify({"success": False, "error": "Invalid admin credentials."}), 401

    token = create_token(admin.id, "admin", {"username": admin.username})
    return jsonify({"success": True, "token": token, "admin": admin.to_dict()})


@auth_bp.route("/admin/me", methods=["GET"])
@require_admin
def get_admin_profile():
    return jsonify({"success": True, "admin": g.current_admin.to_dict()})
