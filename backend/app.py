import os
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from config import Config
from models import BusinessProfile, PrivacySetting, VehicleCategory, db
from routes.admin import admin_bp
from routes.auth import auth_bp
from routes.bookings import bookings_bp
from routes.categories import categories_bp
from routes.contact import contact_bp
from routes.destinations import destinations_bp
from routes.distance import distance_bp
from routes.pricing import pricing_bp
from routes.vehicles import vehicles_bp
from seed import seed_database


def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )

    db.init_app(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(categories_bp)
    app.register_blueprint(vehicles_bp)
    app.register_blueprint(bookings_bp)
    app.register_blueprint(contact_bp)
    app.register_blueprint(distance_bp)
    app.register_blueprint(destinations_bp)
    app.register_blueprint(pricing_bp)
    app.register_blueprint(admin_bp)

    @app.route("/api/health", methods=["GET"])
    def health():
        prof = BusinessProfile.query.first()
        return jsonify({
            "success": True,
            "service": "LEGEND TRAVELS API v2",
            "location": prof.service_area if prof else Config.DEFAULT_LOCATION,
            "contact": prof.phone if prof else Config.DEFAULT_PHONE,
            "routing_provider": app.config["ROUTING_PROVIDER"],
            "google_maps_configured": bool(app.config["GOOGLE_MAPS_API_KEY"]),
            "db_dialect": db.engine.dialect.name,
        })

    @app.route("/api/business", methods=["GET"])
    def business_info():
        prof = BusinessProfile.query.first()
        priv = PrivacySetting.query.first()
        active_cats = VehicleCategory.query.filter_by(is_active=True).all()
        rates = [float(c.rate_per_km) for c in active_cats if c.rate_per_km]
        return jsonify({
            "success": True,
            "business": prof.to_dict() if prof else {
                "name": Config.DEFAULT_BUSINESS_NAME,
                "tagline": Config.DEFAULT_TAGLINE,
                "service_area": Config.DEFAULT_LOCATION,
                "default_pickup": Config.DEFAULT_PICKUP,
                "phone": Config.DEFAULT_PHONE,
                "whatsapp": Config.DEFAULT_WHATSAPP,
            },
            "privacy": priv.to_dict() if priv else None,
            "fleet_rate_summary": {
                "min_rate_per_km": min(rates) if rates else None,
                "max_rate_per_km": max(rates) if rates else None,
                "active_category_count": len(active_cats),
            },
        })

    @app.route("/api/uploads/<path:filename>", methods=["GET"])
    def serve_upload(filename: str):
        return send_from_directory(app.config["UPLOAD_FOLDER"], filename)

    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"success": False, "error": "Requested resource not found."}), 404

    @app.errorhandler(413)
    def file_too_large(_err):
        return jsonify({"success": False, "error": "Uploaded image exceeds the 5 MB limit."}), 413

    @app.errorhandler(500)
    def internal_error(_err):
        db.session.rollback()
        return jsonify({"success": False, "error": "An unexpected server error occurred."}), 500

    with app.app_context():
        db.create_all()
        if not app.config.get("SKIP_SEED") and os.getenv("SKIP_SEED") != "1":
            seed_database()

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(host="0.0.0.0", port=5000, debug=False)
elif os.getenv("SKIP_SEED") != "1":
    app = create_app()
else:
    app = None
