"""
Automated verification suite for LEGEND TRAVELS v2 backend.
Tests every requirement from item #7 of the Master Prompt:
- Stable category IDs (van12, tempo17, mini21) preserved
- 22 passengers rejected on 21-seat mini21
- 350 km at ₹16 = ₹5,600 one way, ₹11,200 round trip
- Changed rate updates every relevant view (/api/categories, /api/business, /api/distance/estimate-manual)
- Cancelled trip releases physical vehicle capacity
- Two overlapping confirmations concurrently CANNOT both succeed (1 succeeds, 1 returns 409)
- Unauthorised visitor cannot access operator data (401/403)
- Viewer role cannot mutate bookings or categories (403)
- Missing routing credentials handled gracefully (502 + allow_manual_distance)
- Empty fleet handled gracefully
- Idempotent retry does not create duplicate booking
- Public tracking lookup strips PII and is rate-limited
- Customer ownership check on cancellation requests
- Price-change approval required before modifying quoted fare
- Indian mobile validation, same endpoint rejection, past IST date rejection
"""
import concurrent.futures
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import os
import sys
from pathlib import Path
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import create_app
from models import AdminUser, Booking, User, Vehicle, VehicleCategory, db
from services.auth_service import hash_password
from services.rate_limiter import track_rate_limiter


def _future_date(days=5) -> str:
    return (datetime.now(ZoneInfo("Asia/Kolkata")) + timedelta(days=days)).strftime("%Y-%m-%d")


@pytest.fixture()
def test_app(tmp_path):
    db_file = tmp_path / "test_legend.db"
    app = create_app({
        "TESTING": True,
        "SQLALCHEMY_DATABASE_URI": f"sqlite:///{db_file.as_posix()}",
        "JWT_SECRET_KEY": "pytest-secret-key-not-for-prod",
        "ROUTING_PROVIDER": "none",
        "GOOGLE_MAPS_API_KEY": "",
        "TRACK_RATE_LIMIT": 5,
        "TRACK_RATE_WINDOW_SEC": 60,
    })
    track_rate_limiter.reset()
    with app.app_context():
        db.session.add(AdminUser(
            username="owner_test",
            password_hash=hash_password("OwnerStrongPass!2026"),
            full_name="Test Owner",
            role="owner",
        ))
        db.session.add(AdminUser(
            username="viewer_test",
            password_hash=hash_password("ViewerStrongPass!2026"),
            full_name="Test Viewer",
            role="viewer",
        ))
        db.session.commit()
    yield app


@pytest.fixture()
def client(test_app):
    return test_app.test_client()


def _login_op(client, username, password):
    r = client.post("/api/auth/admin/login", json={"username": username, "password": password})
    assert r.status_code == 200
    return {"Authorization": f"Bearer {r.get_json()['token']}"}


def test_stable_categories_and_fare_350km(client):
    r = client.get("/api/categories")
    assert r.status_code == 200
    ids = [c["id"] for c in r.get_json()["categories"]]
    assert set(["van12", "tempo17", "mini21"]).issubset(set(ids))

    est = client.post("/api/distance/estimate-manual", json={
        "manual_distance_km": 350,
        "category_id": "mini21",
        "trip_type": "one_way",
    })
    assert est.status_code == 200
    data = est.get_json()
    assert data["is_unverified"] is True
    assert data["one_way_fare"]["estimated_fare"] == 5600.0
    assert data["round_trip_fare"]["estimated_fare"] == 11200.0
    assert data["round_trip_fare"]["return_leg_method"] == "doubled_estimate"


def test_reject_22_passengers_on_mini21(client):
    r = client.post("/api/bookings", json={
        "customer_name": "Arun Kumar",
        "customer_phone": "9876543210",
        "pickup_location": "Cuddalore",
        "destination": "Sabarimala",
        "travel_date": _future_date(5),
        "passengers": 22,
        "category_id": "mini21",
        "trip_type": "one_way",
    })
    assert r.status_code == 400
    assert "21-seat" in r.get_json()["error"]


def test_indian_mobile_same_endpoint_and_past_date_validation(client):
    base = {
        "customer_name": "Arun Kumar",
        "customer_phone": "9876543210",
        "pickup_location": "Cuddalore",
        "destination": "Sabarimala",
        "travel_date": _future_date(5),
        "passengers": 10,
        "category_id": "mini21",
    }
    bad_phone = dict(base, customer_phone="1234567890")
    assert client.post("/api/bookings", json=bad_phone).status_code == 400

    same_loc = dict(base, destination="cuddalore")
    assert client.post("/api/bookings", json=same_loc).status_code == 400

    past = (datetime.now(ZoneInfo("Asia/Kolkata")) - timedelta(days=1)).strftime("%Y-%m-%d")
    past_payload = dict(base, travel_date=past)
    assert client.post("/api/bookings", json=past_payload).status_code == 400

    bad_return = dict(base, return_date=_future_date(3))
    assert client.post("/api/bookings", json=bad_return).status_code == 400


def test_rate_change_updates_all_views(client):
    hdr = _login_op(client, "owner_test", "OwnerStrongPass!2026")
    u = client.put("/api/categories/mini21", json={"rate_per_km": 18.0}, headers=hdr)
    assert u.status_code == 200

    # Category list updated
    cats = client.get("/api/categories").get_json()["categories"]
    mini21 = next(c for c in cats if c["id"] == "mini21")
    assert mini21["rate_per_km"] == 18.0

    # Business summary updated
    biz = client.get("/api/business").get_json()["fleet_rate_summary"]
    assert biz["max_rate_per_km"] == 18.0

    # Estimate API uses new DB rate
    est = client.post("/api/distance/estimate-manual", json={
        "manual_distance_km": 350,
        "category_id": "mini21",
        "trip_type": "one_way",
    }).get_json()
    assert est["one_way_fare"]["estimated_fare"] == 6300.0


def test_idempotent_retry_no_duplicate(client):
    payload = {
        "customer_name": "Karthik",
        "customer_phone": "9876543210",
        "pickup_location": "Cuddalore",
        "destination": "Tirupati",
        "travel_date": _future_date(4),
        "passengers": 12,
        "category_id": "van12",
        "manual_distance_km": 260,
    }
    h = {"Idempotency-Key": "retry-key-abc-123"}
    r1 = client.post("/api/bookings", json=payload, headers=h)
    r2 = client.post("/api/bookings", json=payload, headers=h)
    assert r1.status_code == 201
    assert r2.status_code == 200
    assert r2.get_json()["idempotent_replay"] is True
    assert r1.get_json()["booking"]["booking_reference"] == r2.get_json()["booking"]["booking_reference"]


def test_overlap_confirmation_and_cancel_releases_capacity(client):
    hdr = _login_op(client, "owner_test", "OwnerStrongPass!2026")
    d1, d2 = _future_date(10), _future_date(12)

    b1 = client.post("/api/bookings", json={
        "customer_name": "Trip One",
        "customer_phone": "9876543211",
        "pickup_location": "Cuddalore",
        "destination": "Madurai",
        "travel_date": d1,
        "return_date": d2,
        "passengers": 20,
        "category_id": "mini21",
    }).get_json()["booking"]

    b2 = client.post("/api/bookings", json={
        "customer_name": "Trip Two",
        "customer_phone": "9876543212",
        "pickup_location": "Cuddalore",
        "destination": "Ooty",
        "travel_date": d1,
        "return_date": d2,
        "passengers": 19,
        "category_id": "mini21",
    }).get_json()["booking"]

    # Confirm first
    c1 = client.put(f"/api/bookings/{b1['id']}", json={"booking_status": "Confirmed"}, headers=hdr)
    assert c1.status_code == 200

    # Overlapping confirmation must fail with 409
    c2 = client.put(f"/api/bookings/{b2['id']}", json={"booking_status": "Confirmed"}, headers=hdr)
    assert c2.status_code == 409

    # Cancel first -> releases physical vehicle capacity
    cancel1 = client.put(f"/api/bookings/{b1['id']}", json={"booking_status": "Cancelled"}, headers=hdr)
    assert cancel1.status_code == 200

    # Now second can confirm!
    c2_retry = client.put(f"/api/bookings/{b2['id']}", json={"booking_status": "Confirmed"}, headers=hdr)
    assert c2_retry.status_code == 200


def test_concurrent_overlapping_confirmations_only_one_succeeds(test_app):
    c = test_app.test_client()
    hdr = _login_op(c, "owner_test", "OwnerStrongPass!2026")
    d = _future_date(20)

    b1 = c.post("/api/bookings", json={
        "customer_name": "Race One",
        "customer_phone": "9876543213",
        "pickup_location": "Cuddalore",
        "destination": "Kodaikanal",
        "travel_date": d,
        "passengers": 20,
        "category_id": "mini21",
    }).get_json()["booking"]

    b2 = c.post("/api/bookings", json={
        "customer_name": "Race Two",
        "customer_phone": "9876543214",
        "pickup_location": "Cuddalore",
        "destination": "Kerala",
        "travel_date": d,
        "passengers": 20,
        "category_id": "mini21",
    }).get_json()["booking"]

    def attempt_confirm(bid):
        cli = test_app.test_client()
        return cli.put(f"/api/bookings/{bid}", json={"booking_status": "Confirmed"}, headers=hdr).status_code

    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(attempt_confirm, [b1["id"], b2["id"]]))

    assert sorted(results) == [200, 409]


def test_unauthorized_and_viewer_rbac(client):
    assert client.get("/api/admin/dashboard").status_code == 401
    assert client.get("/api/bookings").status_code == 401
    assert client.get("/api/admin/audit-logs").status_code == 401

    vhdr = _login_op(client, "viewer_test", "ViewerStrongPass!2026")
    assert client.get("/api/admin/dashboard", headers=vhdr).status_code == 200
    assert client.put("/api/categories/mini21", json={"rate_per_km": 99}, headers=vhdr).status_code == 403


def test_missing_routing_credentials_graceful_error(client):
    r = client.post("/api/distance/calculate", json={
        "pickup": "Cuddalore",
        "destination": "Sabarimala",
        "trip_type": "one_way",
    })
    assert r.status_code == 502
    data = r.get_json()
    assert data["allow_manual_distance"] is True
    assert data["allow_enquiry_without_quote"] is True


def test_tracking_privacy_and_rate_limit(client):
    b = client.post("/api/bookings", json={
        "customer_name": "Secret Name",
        "customer_phone": "9876543299",
        "customer_email": "secret@example.com",
        "pickup_location": "Cuddalore",
        "destination": "Madurai",
        "travel_date": _future_date(6),
        "passengers": 10,
        "category_id": "van12",
    }).get_json()["booking"]

    ref = b["booking_reference"]
    t = client.get(f"/api/bookings/track/{ref}")
    assert t.status_code == 200
    pub = t.get_json()["booking"]
    assert pub["booking_status"] == "Pending"
    assert "customer_name" not in pub
    assert "customer_phone" not in pub
    assert "customer_email" not in pub

    # Exhaust limit (5 per minute in test_app)
    for _ in range(4):
        assert client.get(f"/api/bookings/track/{ref}").status_code == 200
    assert client.get(f"/api/bookings/track/{ref}").status_code == 429


def test_customer_ownership_check_and_price_change_approval(client):
    # Register two customers
    c1_tok = client.post("/api/auth/register", json={
        "name": "Alice", "phone": "9876500001", "email": "alice@example.com", "password": "Password123!"
    }).get_json()["token"]
    c2_tok = client.post("/api/auth/register", json={
        "name": "Bob", "phone": "9876500002", "email": "bob@example.com", "password": "Password123!"
    }).get_json()["token"]

    b = client.post("/api/bookings", json={
        "customer_name": "Alice",
        "customer_phone": "9876500001",
        "pickup_location": "Cuddalore",
        "destination": "Pondicherry",
        "travel_date": _future_date(7),
        "passengers": 10,
        "category_id": "van12",
        "manual_distance_km": 350,
    }, headers={"Authorization": f"Bearer {c1_tok}"}).get_json()["booking"]

    # Bob cannot request cancellation for Alice's booking
    assert client.post(
        f"/api/bookings/{b['id']}/request-cancellation",
        json={"reason": "Not mine"},
        headers={"Authorization": f"Bearer {c2_tok}"},
    ).status_code == 403

    # Alice can
    assert client.post(
        f"/api/bookings/{b['id']}/request-cancellation",
        json={"reason": "Change of plan"},
        headers={"Authorization": f"Bearer {c1_tok}"},
    ).status_code == 200

    # Operator changing quoted fare requires approval + reason
    hdr = _login_op(client, "owner_test", "OwnerStrongPass!2026")
    unapproved = client.put(f"/api/bookings/{b['id']}", json={"final_fare": 6000}, headers=hdr)
    assert unapproved.status_code == 400

    approved = client.put(
        f"/api/bookings/{b['id']}",
        json={"final_fare": 6000, "price_approved": True, "price_change_reason": "Extra pickup point"},
        headers=hdr,
    )
    assert approved.status_code == 200
    assert approved.get_json()["booking"]["price_approved_by"] == "owner_test"


def test_empty_fleet_handled_gracefully(test_app):
    with test_app.app_context():
        VehicleCategory.query.update({"is_active": False})
        db.session.commit()
    cli = test_app.test_client()
    r = cli.get("/api/categories")
    assert r.status_code == 200
    assert r.get_json()["categories"] == []
    biz = cli.get("/api/business").get_json()["fleet_rate_summary"]
    assert biz["min_rate_per_km"] is None
    assert biz["active_category_count"] == 0
