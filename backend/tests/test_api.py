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

    # Provider details (by id and by structured provider_code)
    first_item = data["items"][0]
    first_id = first_item["id"]
    first_code = first_item["provider_code"]
    assert first_code and first_code.startswith("MP-")

    detail = client.get(f"/api/v1/providers/{first_id}")
    assert detail.status_code == 200
    assert detail.json()["id"] == first_id

    detail_by_code = client.get(f"/api/v1/providers/{first_code}")
    assert detail_by_code.status_code == 200
    assert detail_by_code.json()["provider_code"] == first_code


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


def test_brd_extras_districts_bounds_masking_replies_and_audit_logs(client):
    # 1. 55 MP districts
    districts = client.get("/api/v1/meta/districts")
    assert districts.status_code == 200
    assert len(districts.json()) == 55

    # 2. Guest sees masked phone; authenticated user sees full phone
    guest_list = client.get("/api/v1/providers", params={"city": "Bhopal"}).json()["items"]
    assert guest_list[0]["phone_masked"] is True
    assert "XXX" in guest_list[0]["phone"]

    citizen_token = login_user(client, "citizen@yellowdiary.local", "Citizen@12345")
    auth_detail = client.get(
        f"/api/v1/providers/{guest_list[0]['id']}",
        headers=auth_headers(citizen_token),
    ).json()
    assert auth_detail["phone_masked"] is False
    assert "XXX" not in auth_detail["phone"]

    # 3. Bounding-box search
    bounds = client.get(
        "/api/v1/providers/bounds",
        params={"min_lat": 22.0, "max_lat": 24.0, "min_lon": 77.0, "max_lon": 78.0},
    )
    assert bounds.status_code == 200
    assert len(bounds.json()) >= 1

    # 4. Review reply & flag
    provider_token = login_user(client, "provider@yellowdiary.local", "Provider@12345")
    prov_dash = client.get("/api/v1/provider/dashboard", headers=auth_headers(provider_token)).json()
    pid = prov_dash["provider"]["id"]
    revs = client.get(f"/api/v1/providers/{pid}/reviews").json()
    if revs:
        rid = revs[0]["id"]
        reply = client.patch(
            f"/api/v1/reviews/{rid}/reply",
            headers=auth_headers(provider_token),
            json={"provider_reply": "Thank you for your feedback!"},
        )
        assert reply.status_code == 200
        assert reply.json()["provider_reply"] == "Thank you for your feedback!"

        flag = client.post(f"/api/v1/reviews/{rid}/flag", headers=auth_headers(citizen_token))
        assert flag.status_code == 200
        assert flag.json()["is_flagged"] is True

    # 5. Audit logs & refresh token
    admin_token = login_user(client, "admin@yellowdiary.local", "Admin@12345")
    logs = client.get("/api/v1/admin/audit-logs", headers=auth_headers(admin_token))
    assert logs.status_code == 200
    assert len(logs.json()) >= 1


def test_ai_smart_search_parse(client):
    res = client.post(
        "/api/v1/ai/parse-search",
        json={"query": "My split AC is leaking water in Mumbai under 400 verified"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["category_name"] == "AC Repair"
    assert data["city"] == "Mumbai"
    assert data["state"] == "MH"
    assert data["max_charge"] == 400.0
    assert data["verified_only"] is True


def test_ai_review_insights_and_security(client):
    providers = client.get("/api/v1/providers?limit=1").json()["items"]
    assert len(providers) >= 1
    pid = providers[0]["id"]

    res = client.get(f"/api/v1/ai/providers/{pid}/review-insights")
    assert res.status_code == 200
    body = res.json()
    assert body["provider_id"] == pid
    assert isinstance(body["summary"], str) and len(body["summary"]) > 10
    if body["review_count"] > 0:
        assert body["positive_pct"] + body["neutral_pct"] + body["negative_pct"] == 100

    # Security: non-existent provider -> 404, invalid id -> 422
    assert client.get("/api/v1/ai/providers/9999999/review-insights").status_code == 404
    assert client.get("/api/v1/ai/providers/0/review-insights").status_code == 422


def test_ai_issue_triage_and_security(client):
    res = client.post(
        "/api/v1/ai/triage",
        json={"issue": "Sparking electrical switchboard in kitchen\x00\x07"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["recommended_category_name"] == "Electrician"
    assert data["urgency"] in {"LOW", "MEDIUM", "HIGH"}
    assert len(data["safety_tips"]) >= 2
    assert "112" in data["disclaimer"]

    # Security: input length validation
    assert client.post("/api/v1/ai/triage", json={"issue": "hi"}).status_code == 422
    assert client.post("/api/v1/ai/triage", json={"issue": "a" * 450}).status_code == 422


def test_ai_rate_limiter_blocks_excess_requests():
    from fastapi import HTTPException
    from starlette.requests import Request
    from app.core.rate_limit import rate_limit

    dep = rate_limit("pytest-ai-rl", max_requests=2, window_seconds=60)
    req = Request({"type": "http", "client": ("10.0.0.99", 12345), "headers": []})
    dep(req)
    dep(req)
    try:
        dep(req)
        assert False, "Expected 429 HTTPException"
    except HTTPException as exc:
        assert exc.status_code == 429
