def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def login_user(client, email: str, password: str) -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_health_and_categories(client):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["app"] == "Yellow Diary"

    cats = client.get("/api/v1/categories")
    assert cats.status_code == 200
    assert len(cats.json()) >= 10


def test_register_login_and_me(client):
    reg_payload = {
        "full_name": "Test Citizen",
        "email": "test.citizen.new@yellowdiary.local",
        "phone": "9826099901",
        "password": "Password@123",
        "role": "CITIZEN",
    }
    res = client.post("/api/v1/auth/register", json=reg_payload)
    assert res.status_code == 201
    token = res.json()["access_token"]

    # Duplicate email fails
    dup = client.post("/api/v1/auth/register", json=reg_payload)
    assert dup.status_code == 409

    # Invalid login
    bad = client.post(
        "/api/v1/auth/login",
        json={"email": reg_payload["email"], "password": "WrongPassword"},
    )
    assert bad.status_code == 401

    # Current user
    me = client.get("/api/v1/auth/me", headers=auth_headers(token))
    assert me.status_code == 200
    assert me.json()["email"] == reg_payload["email"]
    assert "password_hash" not in me.json()


def test_provider_listing_and_filters(client):
    res = client.get("/api/v1/providers")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] >= 18

    # City filter
    bhopal = client.get("/api/v1/providers", params={"city": "Bhopal"})
    assert bhopal.status_code == 200
    assert all(p["city"] == "Bhopal" for p in bhopal.json()["items"])

    # Category filter
    cats = client.get("/api/v1/categories").json()
    elec = next(c for c in cats if c["slug"] == "electrician")
    by_cat = client.get("/api/v1/providers", params={"category_id": elec["id"]})
    assert by_cat.status_code == 200
    assert all(p["category_id"] == elec["id"] for p in by_cat.json()["items"])

    # Provider details
    first_id = data["items"][0]["id"]
    detail = client.get(f"/api/v1/providers/{first_id}")
    assert detail.status_code == 200
    assert detail.json()["id"] == first_id


def test_provider_creation_and_ownership(client):
    # Register a new provider
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "New Provider",
            "email": "new.provider.test@yellowdiary.local",
            "phone": "9826099902",
            "password": "Password@123",
            "role": "PROVIDER",
        },
    )
    assert reg.status_code == 201
    p_token = reg.json()["access_token"]

    cats = client.get("/api/v1/categories").json()
    cat_id = cats[0]["id"]

    create_res = client.post(
        "/api/v1/providers",
        headers=auth_headers(p_token),
        json={
            "business_name": "Test MP Services",
            "category_id": cat_id,
            "description": "Reliable local service testing provider creation.",
            "experience_years": 4,
            "visiting_charge": 200,
            "phone": "9826099902",
            "address": "10 New Market",
            "locality": "New Market",
            "city": "Bhopal",
            "district": "Bhopal",
            "pincode": "462003",
            "latitude": 23.235,
            "longitude": 77.401,
            "working_hours": "9:00 AM - 7:00 PM",
            "availability": "AVAILABLE",
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["verification_status"] == "UNVERIFIED"

    # Existing seeded provider cannot edit this new provider's profile
    other_provider_token = login_user(client, "provider@yellowdiary.local", "Provider@12345")
    forbidden_edit = client.patch(
        f"/api/v1/providers/{created['id']}",
        headers=auth_headers(other_provider_token),
        json={"visiting_charge": 500},
    )
    assert forbidden_edit.status_code == 403


def test_reviews_flow_and_duplicate_prevention(client):
    # Register fresh citizen
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Reviewer Citizen",
            "email": "reviewer.citizen@yellowdiary.local",
            "phone": "9826099903",
            "password": "Password@123",
            "role": "CITIZEN",
        },
    )
    c_token = reg.json()["access_token"]

    providers = client.get("/api/v1/providers").json()["items"]
    target_id = providers[0]["id"]

    # Submit review
    r1 = client.post(
        f"/api/v1/providers/{target_id}/reviews",
        headers=auth_headers(c_token),
        json={"rating": 5, "comment": "Excellent and punctual technician!"},
    )
    assert r1.status_code == 201
    review_id = r1.json()["id"]

    # Duplicate review blocked
    r2 = client.post(
        f"/api/v1/providers/{target_id}/reviews",
        headers=auth_headers(c_token),
        json={"rating": 4, "comment": "Second attempt"},
    )
    assert r2.status_code == 409

    # Edit own review
    edit_res = client.patch(
        f"/api/v1/reviews/{review_id}",
        headers=auth_headers(c_token),
        json={"rating": 4, "comment": "Updated review text."},
    )
    assert edit_res.status_code == 200
    assert edit_res.json()["rating"] == 4


def test_admin_authorization_and_verification_workflow(client):
    citizen_token = login_user(client, "citizen@yellowdiary.local", "Citizen@12345")
    admin_token = login_user(client, "admin@yellowdiary.local", "Admin@12345")
    provider_token = login_user(client, "new.provider.test@yellowdiary.local", "Password@123")

    # Citizen cannot access admin endpoints
    unauth = client.get("/api/v1/admin/dashboard", headers=auth_headers(citizen_token))
    assert unauth.status_code == 403

    # Provider submits verification request
    vr_res = client.post(
        "/api/v1/verification/requests",
        headers=auth_headers(provider_token),
        json={
            "description": "Submitting demo verification for Test MP Services.",
            "reference_number": "TEST-REF-001",
        },
    )
    assert vr_res.status_code == 201
    vr_id = vr_res.json()["id"]

    # Admin approves verification
    approve_res = client.patch(
        f"/api/v1/admin/verifications/{vr_id}",
        headers=auth_headers(admin_token),
        json={"status": "VERIFIED", "admin_remarks": "Verified in automated test."},
    )
    assert approve_res.status_code == 200
    assert approve_res.json()["status"] == "VERIFIED"

    # Reject test on another pending request
    pending_list = client.get(
        "/api/v1/admin/verifications",
        params={"status": "PENDING_VERIFICATION"},
        headers=auth_headers(admin_token),
    ).json()
    if pending_list:
        rej_id = pending_list[0]["id"]
        rej_res = client.patch(
            f"/api/v1/admin/verifications/{rej_id}",
            headers=auth_headers(admin_token),
            json={"status": "REJECTED", "admin_remarks": "Rejected in test."},
        )
        assert rej_res.status_code == 200
        assert rej_res.json()["status"] == "REJECTED"
