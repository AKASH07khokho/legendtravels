from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from config import Config
from models import db
from routes.admin import admin_bp
from routes.auth import auth_bp
from routes.bookings import bookings_bp
from routes.contact import contact_bp
from routes.destinations import destinations_bp
from routes.distance import distance_bp
from routes.pricing import pricing_bp
from routes.vehicles import vehicles_bp
from seed import seed_database


def create_app() -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(
        app,
        resources={r"/api/*": {"origins": Config.CORS_ORIGINS}},
        supports_credentials=True,
    )

    db.init_app(app)

    # Register blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(vehicles_bp)
    app.register_blueprint(bookings_bp)
    app.register_blueprint(contact_bp)
    app.register_blueprint(distance_bp)
    app.register_blueprint(destinations_bp)
    app.register_blueprint(pricing_bp)
    app.register_blueprint(admin_bp)

    @app.route("/api/health", methods=["GET"])
    def health():
        return jsonify({
            "success": True,
            "service": "LEGEND TRAVELS API",
            "location": Config.BUSINESS_LOCATION,
            "contact": Config.BUSINESS_PHONE,
            "maps_provider": "google_maps_routes" if Config.GOOGLE_MAPS_API_KEY else "osrm_openstreetmap",
        })

    @app.route("/api/business", methods=["GET"])
    def business_info():
        return jsonify({
            "success": True,
            "business": {
                "name": Config.BUSINESS_NAME,
                "location": Config.BUSINESS_LOCATION,
                "phone": Config.BUSINESS_PHONE,
                "whatsapp": Config.BUSINESS_WHATSAPP,
                "tagline": "Your Journey, Our Responsibility.",
                "subtitle": "Reliable Tourist Van and Bus Rental Services for Your Memorable Journeys.",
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
        seed_database()

    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
