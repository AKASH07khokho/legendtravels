import json
from flask import request
from models import AuditLog, db


def record_audit(actor, action: str, entity_type: str, entity_id: str | int | None, summary: str, details: dict | None = None):
    """Persist an operator audit log entry (never stores secrets or passwords)."""
    try:
        log = AuditLog(
            actor_username=getattr(actor, "username", "system"),
            actor_role=getattr(actor, "role", "system"),
            action=action,
            entity_type=entity_type,
            entity_id=str(entity_id) if entity_id is not None else None,
            summary=summary[:300],
            details_json=json.dumps(details, default=str) if details else None,
            ip_address=request.remote_addr if request else None,
        )
        db.session.add(log)
        db.session.commit()
    except Exception:
        db.session.rollback()
