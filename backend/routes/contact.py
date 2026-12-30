import re
from flask import Blueprint, jsonify, request
from models import ContactMessage, db
from services.auth_service import require_admin

contact_bp = Blueprint("contact", __name__, url_prefix="/api/contact")


@contact_bp.route("", methods=["POST"])
def submit_contact_message():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name", "")).strip()
    phone = re.sub(r"[^\d+]", "", str(data.get("phone", "")).strip())
    email = str(data.get("email", "")).strip().lower()
    subject = str(data.get("subject", "General Enquiry")).strip() or "General Enquiry"
    message = str(data.get("message", "")).strip()

    if len(name) < 2:
        return jsonify({"success": False, "error": "Please enter your name."}), 400
    if len(phone) < 10:
        return jsonify({"success": False, "error": "Please enter a valid 10-digit mobile number."}), 400
    if len(message) < 5:
        return jsonify({"success": False, "error": "Please enter your enquiry message."}), 400

    entry = ContactMessage(
        name=name,
        phone=phone,
        email=email or None,
        subject=subject,
        message=message,
        status="new",
    )
    db.session.add(entry)
    db.session.commit()

    return jsonify({
        "success": True,
        "message": "Thank you! Your message has been received. LEGEND TRAVELS will contact you shortly.",
        "contact_message": entry.to_dict(),
    }), 201


@contact_bp.route("", methods=["GET"])
@require_admin
def list_contact_messages():
    items = ContactMessage.query.order_by(ContactMessage.created_at.desc()).all()
    return jsonify({"success": True, "messages": [m.to_dict() for m in items]})


@contact_bp.route("/<int:msg_id>", methods=["PUT", "PATCH"])
@require_admin
def update_contact_message(msg_id: int):
    entry = ContactMessage.query.get(msg_id)
    if not entry:
        return jsonify({"success": False, "error": "Message not found."}), 404
    data = request.get_json(silent=True) or {}
    if "status" in data:
        new_status = str(data["status"]).strip().lower()
        if new_status in {"new", "read", "replied"}:
            entry.status = new_status
    db.session.commit()
    return jsonify({"success": True, "contact_message": entry.to_dict()})
