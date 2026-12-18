from datetime import datetime, timedelta, timezone
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.security import get_password_hash
from app.db.india_locations_data import INDIA_MAJOR_CITIES, INDIA_STATES
from app.db.init_db import init_db
from app.db.mp_districts_data import MP_DISTRICTS
from app.db.session import SessionLocal
from app.models.category import ServiceCategory
from app.models.district import MPDistrict
from app.models.enums import AvailabilityStatus, UserRole, VerificationStatus
from app.models.location import IndiaCity, IndiaState
from app.models.provider import ServiceProvider
from app.models.review import Review
from app.models.user import User
from app.models.verification import VerificationRequest
from app.services.provider_service import generate_unique_provider_code
from app.services.rating_service import recalculate_provider_ratings

CATEGORIES = [
    ("Electrician", "electrician", "Wiring, switchboards, MCB repair, inverter setup, and electrical safety.", "Zap"),
    ("Plumber", "plumber", "Pipe leaks, tap fitting, bathroom sanitaryware, and water tank plumbing.", "Droplets"),
    ("Carpenter", "carpenter", "Furniture repair, door locks, modular woodwork, and custom fittings.", "Hammer"),
    ("AC Repair", "ac-repair", "Split & window AC servicing, gas refilling, installation, and cooling issues.", "Wind"),
    ("Appliance Repair", "appliance-repair", "Washing machine, refrigerator, microwave, and geyser servicing.", "Wrench"),
    ("Painter", "painter", "Interior and exterior house painting, waterproofing, and texture finishes.", "Paintbrush"),
    ("Cleaning", "cleaning", "Deep home cleaning, kitchen & bathroom sanitization, and sofa cleaning.", "Sparkles"),
    ("Mechanic", "mechanic", "Two-wheeler and car breakdown assistance, servicing, and diagnostics.", "Car"),
    ("RO Repair", "ro-repair", "RO water purifier installation, filter replacement, and TDS calibration.", "Filter"),
    ("Pest Control", "pest-control", "Termite, cockroach, rodent, and general residential pest treatment.", "Bug"),
]

# 18 realistic demo providers across 6 Madhya Pradesh cities
DEMO_PROVIDERS = [
    # Primary demo provider account (provider@yellowdiary.local)
    {
        "email": "provider@yellowdiary.local",
        "full_name": "Rajesh Sharma",
        "user_phone": "9826011001",
        "business_name": "Sharma Electricals & Home Care",
        "category_slug": "electrician",
        "description": "Demo listing: 12+ years of residential and commercial electrical troubleshooting, MCB distribution board upgrades, inverter installation, and earthing work across Bhopal.",
        "experience_years": 12,
        "visiting_charge": 199.0,
        "phone": "9826011001",
        "address": "Shop 14, Zone-II, Maharana Pratap Nagar",
        "locality": "MP Nagar",
        "city": "Bhopal",
        "district": "Bhopal",
        "pincode": "462011",
        "latitude": 23.2332,
        "longitude": 77.4343,
        "working_hours": "8:30 AM - 8:30 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.VERIFIED,
    },
    {
        "email": "verma.plumbing@yellowdiary.local",
        "full_name": "Mahesh Verma",
        "user_phone": "9826011002",
        "business_name": "Verma Rapid Plumbing Solutions",
        "category_slug": "plumber",
        "description": "Demo listing: Fast leak detection, concealed pipe repair, bathroom fitting, and overhead tank cleaning in Arera Colony and nearby Bhopal sectors.",
        "experience_years": 9,
        "visiting_charge": 150.0,
        "phone": "9826011002",
        "address": "E-4/82, Arera Colony",
        "locality": "Arera Colony",
        "city": "Bhopal",
        "district": "Bhopal",
        "pincode": "462016",
        "latitude": 23.2167,
        "longitude": 77.4331,
        "working_hours": "9:00 AM - 7:30 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.VERIFIED,
    },
    {
        "email": "kolar.cool@yellowdiary.local",
        "full_name": "Imran Khan",
        "user_phone": "9826011003",
        "business_name": "Bhopal CoolTech AC Service",
        "category_slug": "ac-repair",
        "description": "Demo listing: Split and inverter AC jet servicing, PCB diagnostics, copper piping, and seasonal maintenance across Kolar Road.",
        "experience_years": 8,
        "visiting_charge": 299.0,
        "phone": "9826011003",
        "address": "Plot 21, Banjari Chowk, Kolar Road",
        "locality": "Kolar Road",
        "city": "Bhopal",
        "district": "Bhopal",
        "pincode": "462042",
        "latitude": 23.1785,
        "longitude": 77.4170,
        "working_hours": "9:00 AM - 8:00 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.PENDING_VERIFICATION,
    },
    {
        "email": "patel.wood@yellowdiary.local",
        "full_name": "Dinesh Patel",
        "user_phone": "9826011004",
        "business_name": "Patel Timber & Modular Works",
        "category_slug": "carpenter",
        "description": "Demo listing: Custom wardrobes, kitchen cabinet hinges, door alignment, and antique furniture restoration in Vijay Nagar, Indore.",
        "experience_years": 15,
        "visiting_charge": 250.0,
        "phone": "9826011004",
        "address": "48 Scheme No. 54, Vijay Nagar",
        "locality": "Vijay Nagar",
        "city": "Indore",
        "district": "Indore",
        "pincode": "452010",
        "latitude": 22.7533,
        "longitude": 75.8937,
        "working_hours": "9:30 AM - 7:00 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.VERIFIED,
    },
    {
        "email": "malwa.appliances@yellowdiary.local",
        "full_name": "Suresh Joshi",
        "user_phone": "9826011005",
        "business_name": "Malwa Appliance Care",
        "category_slug": "appliance-repair",
        "description": "Demo listing: Doorstep repair for front-load washing machines, double-door refrigerators, and convection microwaves in Palasia.",
        "experience_years": 10,
        "visiting_charge": 249.0,
        "phone": "9826011005",
        "address": "12/3 New Palasia",
        "locality": "New Palasia",
        "city": "Indore",
        "district": "Indore",
        "pincode": "452001",
        "latitude": 22.7244,
        "longitude": 75.8839,
        "working_hours": "9:00 AM - 8:00 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.VERIFIED,
    },
    {
        "email": "indore.sparks@yellowdiary.local",
        "full_name": "Anil Chouhan",
        "user_phone": "9826011006",
        "business_name": "Chouhan Smart Electric",
        "category_slug": "electrician",
        "description": "Demo listing: Home automation switches, chandelier mounting, three-phase fault finding, and earthing testing in Bhawarkua.",
        "experience_years": 6,
        "visiting_charge": 179.0,
        "phone": "9826011006",
        "address": "89 Bhawarkua Main Road",
        "locality": "Bhawarkua",
        "city": "Indore",
        "district": "Indore",
        "pincode": "452001",
        "latitude": 22.6928,
        "longitude": 75.8676,
        "working_hours": "8:00 AM - 9:00 PM",
        "availability": AvailabilityStatus.BUSY,
        "verification_status": VerificationStatus.UNVERIFIED,
    },
    {
        "email": "indore.clean@yellowdiary.local",
        "full_name": "Pooja Tiwari",
        "user_phone": "9826011007",
        "business_name": "SparklePro Home Cleaning",
        "category_slug": "cleaning",
        "description": "Demo listing: Eco-friendly deep house cleaning, mechanized bathroom descaling, and sofa shampooing across Indore.",
        "experience_years": 5,
        "visiting_charge": 399.0,
        "phone": "9826011007",
        "address": "22 Sudama Nagar",
        "locality": "Sudama Nagar",
        "city": "Indore",
        "district": "Indore",
        "pincode": "452009",
        "latitude": 22.6953,
        "longitude": 75.8330,
        "working_hours": "8:00 AM - 6:30 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.VERIFIED,
    },
    {
        "email": "jbp.ro@yellowdiary.local",
        "full_name": "Rakesh Dubey",
        "user_phone": "9826011008",
        "business_name": "Narmada Pure RO Services",
        "category_slug": "ro-repair",
        "description": "Demo listing: Complete RO+UV water purifier servicing, membrane replacement, and TDS testing in Wright Town and Napier Town.",
        "experience_years": 7,
        "visiting_charge": 149.0,
        "phone": "9826011008",
        "address": "56 Wright Town",
        "locality": "Wright Town",
        "city": "Jabalpur",
        "district": "Jabalpur",
        "pincode": "482002",
        "latitude": 23.1620,
        "longitude": 79.9322,
        "working_hours": "9:00 AM - 7:30 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.VERIFIED,
    },
    {
        "email": "jbp.painters@yellowdiary.local",
        "full_name": "Kamlesh Yadav",
        "user_phone": "9826011009",
        "business_name": "Yadav Royal Painters",
        "category_slug": "painter",
        "description": "Demo listing: Interior emulsion, damp-proof exterior coatings, putty finishing, and stencil wall art in Jabalpur.",
        "experience_years": 14,
        "visiting_charge": 199.0,
        "phone": "9826011009",
        "address": "104 Civil Lines",
        "locality": "Civil Lines",
        "city": "Jabalpur",
        "district": "Jabalpur",
        "pincode": "482001",
        "latitude": 23.1686,
        "longitude": 79.9537,
        "working_hours": "9:00 AM - 6:00 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.PENDING_VERIFICATION,
    },
    {
        "email": "jbp.pest@yellowdiary.local",
        "full_name": "Vikram Sen",
        "user_phone": "9826011010",
        "business_name": "ShieldGuard Pest Control",
        "category_slug": "pest-control",
        "description": "Demo listing: Odorless gel cockroach control, pre/post-construction anti-termite treatment, and rodent management.",
        "experience_years": 8,
        "visiting_charge": 349.0,
        "phone": "9826011010",
        "address": "18 Vijay Nagar",
        "locality": "Vijay Nagar",
        "city": "Jabalpur",
        "district": "Jabalpur",
        "pincode": "482002",
        "latitude": 23.1859,
        "longitude": 79.9145,
        "working_hours": "9:00 AM - 7:00 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.VERIFIED,
    },
    {
        "email": "gwl.mech@yellowdiary.local",
        "full_name": "Harpreet Singh",
        "user_phone": "9826011011",
        "business_name": "Gwalior AutoAid Mechanics",
        "category_slug": "mechanic",
        "description": "Demo listing: On-spot battery jumpstart, two-wheeler & car periodic servicing, brake pad replacement, and OBD scanning.",
        "experience_years": 11,
        "visiting_charge": 299.0,
        "phone": "9826011011",
        "address": "Plot 9, City Centre",
        "locality": "City Centre",
        "city": "Gwalior",
        "district": "Gwalior",
        "pincode": "474011",
        "latitude": 26.2124,
        "longitude": 78.1772,
        "working_hours": "8:00 AM - 9:00 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.VERIFIED,
    },
    {
        "email": "gwl.plumber@yellowdiary.local",
        "full_name": "Manoj Kushwah",
        "user_phone": "9826011012",
        "business_name": "Kushwah Pipe & Sanitary",
        "category_slug": "plumber",
        "description": "Demo listing: Motor pump installation, kitchen sink unclogging, and CPVC pipeline fitting in Lashkar, Gwalior.",
        "experience_years": 7,
        "visiting_charge": 149.0,
        "phone": "9826011012",
        "address": "33 Jayendraganj, Lashkar",
        "locality": "Lashkar",
        "city": "Gwalior",
        "district": "Gwalior",
        "pincode": "474009",
        "latitude": 26.2036,
        "longitude": 78.1578,
        "working_hours": "9:00 AM - 7:30 PM",
        "availability": AvailabilityStatus.ON_LEAVE,
        "verification_status": VerificationStatus.UNVERIFIED,
    },
    {
        "email": "gwl.ac@yellowdiary.local",
        "full_name": "Deepak Tomar",
        "user_phone": "9826011013",
        "business_name": "Tomar HVAC & AC Care",
        "category_slug": "ac-repair",
        "description": "Demo listing: AC gas charging, compressor check, and window AC uninstallation in Morar, Gwalior.",
        "experience_years": 6,
        "visiting_charge": 275.0,
        "phone": "9826011013",
        "address": "72 Bara Bazar, Morar",
        "locality": "Morar",
        "city": "Gwalior",
        "district": "Gwalior",
        "pincode": "474006",
        "latitude": 26.2298,
        "longitude": 78.2236,
        "working_hours": "9:30 AM - 8:00 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.REJECTED,
    },
    {
        "email": "ujn.elec@yellowdiary.local",
        "full_name": "Nitin Solanki",
        "user_phone": "9826011014",
        "business_name": "Mahakal Power & Electricals",
        "category_slug": "electrician",
        "description": "Demo listing: Reliable house wiring, ceiling fan & geyser installation, and emergency short-circuit repair in Freeganj, Ujjain.",
        "experience_years": 9,
        "visiting_charge": 150.0,
        "phone": "9826011014",
        "address": "15 Tower Chowk, Freeganj",
        "locality": "Freeganj",
        "city": "Ujjain",
        "district": "Ujjain",
        "pincode": "456010",
        "latitude": 23.1828,
        "longitude": 75.7885,
        "working_hours": "8:30 AM - 8:30 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.VERIFIED,
    },
    {
        "email": "ujn.ro@yellowdiary.local",
        "full_name": "Ashok Parmar",
        "user_phone": "9826011015",
        "business_name": "Avantika WaterTech RO",
        "category_slug": "ro-repair",
        "description": "Demo listing: Annual RO maintenance, sediment & carbon filter changes, and booster pump repair in Ujjain.",
        "experience_years": 5,
        "visiting_charge": 140.0,
        "phone": "9826011015",
        "address": "41 Rishi Nagar",
        "locality": "Rishi Nagar",
        "city": "Ujjain",
        "district": "Ujjain",
        "pincode": "456010",
        "latitude": 23.1654,
        "longitude": 75.7929,
        "working_hours": "9:00 AM - 7:00 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.PENDING_VERIFICATION,
    },
    {
        "email": "sgr.carpenter@yellowdiary.local",
        "full_name": "Brijesh Vishwakarma",
        "user_phone": "9826011016",
        "business_name": "Vishwakarma Craft & Carpentry",
        "category_slug": "carpenter",
        "description": "Demo listing: Door fitting, wooden bed repair, window mesh framing, and office desk assembly in Makronia, Sagar.",
        "experience_years": 13,
        "visiting_charge": 180.0,
        "phone": "9826011016",
        "address": "28 Makronia Chauraha",
        "locality": "Makronia",
        "city": "Sagar",
        "district": "Sagar",
        "pincode": "470004",
        "latitude": 23.8475,
        "longitude": 78.7905,
        "working_hours": "9:00 AM - 7:00 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.VERIFIED,
    },
    {
        "email": "sgr.appliance@yellowdiary.local",
        "full_name": "Rohan Sahu",
        "user_phone": "9826011017",
        "business_name": "Bundelkhand Appliance Fix",
        "category_slug": "appliance-repair",
        "description": "Demo listing: Refrigerator thermostat replacement, washing machine drum repair, and mixer-grinder servicing in Civil Lines, Sagar.",
        "experience_years": 6,
        "visiting_charge": 199.0,
        "phone": "9826011017",
        "address": "7 Civil Lines",
        "locality": "Civil Lines",
        "city": "Sagar",
        "district": "Sagar",
        "pincode": "470001",
        "latitude": 23.8388,
        "longitude": 78.7378,
        "working_hours": "9:30 AM - 7:30 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.UNVERIFIED,
    },
    {
        "email": "bpl.pest@yellowdiary.local",
        "full_name": "Farhan Siddiqui",
        "user_phone": "9826011018",
        "business_name": "LakeCity Pest Solutions",
        "category_slug": "pest-control",
        "description": "Demo listing: Safe herbal cockroach treatment, termite barrier drilling, and bedbug sanitization in Shahpura, Bhopal.",
        "experience_years": 10,
        "visiting_charge": 350.0,
        "phone": "9826011018",
        "address": "B-12 Shahpura Sector A",
        "locality": "Shahpura",
        "city": "Bhopal",
        "district": "Bhopal",
        "pincode": "462039",
        "latitude": 23.1995,
        "longitude": 77.4202,
        "working_hours": "9:00 AM - 7:00 PM",
        "availability": AvailabilityStatus.AVAILABLE,
        "verification_status": VerificationStatus.VERIFIED,
    },
]


def seed_database(db: Session) -> None:
    # 0. Seed 36 Indian States/UTs & 94 Major Cities
    state_map: dict[str, IndiaState] = {}
    for code, name in INDIA_STATES:
        st = db.query(IndiaState).filter(IndiaState.code == code).first()
        if not st:
            st = IndiaState(code=code, name=name)
            db.add(st)
            db.flush()
        state_map[code] = st

    existing_cities = {
        (c.name.lower(), c.state_code.upper())
        for c in db.query(IndiaCity.name, IndiaCity.state_code).all()
    }
    cities_to_add = []
    for city_name, city_code, state_code, state_name, lat, lon in INDIA_MAJOR_CITIES:
        if (city_name.lower(), state_code.upper()) not in existing_cities:
            cities_to_add.append(
                IndiaCity(
                    name=city_name,
                    code=city_code,
                    state_id=state_map[state_code].id,
                    state_code=state_code,
                    state_name=state_name,
                    latitude=lat,
                    longitude=lon,
                )
            )
    if cities_to_add:
        db.add_all(cities_to_add)
        db.flush()

    # 0b. Seed 55 Madhya Pradesh Districts
    for name, division, lat, lon in MP_DISTRICTS:
        if not db.query(MPDistrict).filter(MPDistrict.name == name).first():
            db.add(MPDistrict(name=name, division=division, center_lat=lat, center_lon=lon))
    db.flush()

    # 1. Seed Categories
    category_map: dict[str, ServiceCategory] = {}
    for name, slug, desc, icon in CATEGORIES:
        cat = db.query(ServiceCategory).filter(ServiceCategory.slug == slug).first()
        if not cat:
            cat = ServiceCategory(
                name=name,
                slug=slug,
                description=desc,
                icon_name=icon,
                is_active=True,
            )
            db.add(cat)
            db.flush()
        category_map[slug] = cat

    # 2. Seed Admin & Super Admin Accounts
    admin = db.query(User).filter(User.email == "admin@yellowdiary.local").first()
    if not admin:
        admin = User(
            full_name="Yellow Diary Admin",
            email="admin@yellowdiary.local",
            phone="9000000001",
            password_hash=get_password_hash("Admin@12345"),
            role=UserRole.ADMIN,
            is_active=True,
        )
        db.add(admin)
        db.flush()

    super_admin = db.query(User).filter(User.email == "superadmin@yellowdiary.local").first()
    if not super_admin:
        super_admin = User(
            full_name="Yellow Diary Super Admin",
            email="superadmin@yellowdiary.local",
            phone="9000000000",
            password_hash=get_password_hash("SuperAdmin@12345"),
            role=UserRole.SUPER_ADMIN,
            is_active=True,
        )
        db.add(super_admin)
        db.flush()

    # 3. Seed Citizen Accounts
    citizen_specs = [
        ("Aarav Agarwal", "citizen@yellowdiary.local", "9000000002", "Citizen@12345"),
        ("Priya Kulkarni", "priya.citizen@yellowdiary.local", "9000000003", "Citizen@12345"),
        ("Rohit Saxena", "rohit.citizen@yellowdiary.local", "9000000004", "Citizen@12345"),
        ("Neha Verma", "neha.citizen@yellowdiary.local", "9000000005", "Citizen@12345"),
        ("Vikas Nair", "vikas.citizen@yellowdiary.local", "9000000006", "Citizen@12345"),
        ("Anjali Deshmukh", "anjali.citizen@yellowdiary.local", "9000000007", "Citizen@12345"),
    ]
    shared_citizen_hash = get_password_hash("Citizen@12345")
    citizens: list[User] = []
    for full_name, email, phone, _pwd in citizen_specs:
        c = db.query(User).filter(User.email == email).first()
        if not c:
            c = User(
                full_name=full_name,
                email=email,
                phone=phone,
                password_hash=shared_citizen_hash,
                role=UserRole.CITIZEN,
                is_active=True,
            )
            db.add(c)
            db.flush()
        citizens.append(c)

    # 4. Seed Demo Providers
    seeded_providers: list[ServiceProvider] = []
    for idx, pdata in enumerate(DEMO_PROVIDERS):
        user = db.query(User).filter(User.email == pdata["email"]).first()
        if not user:
            user = User(
                full_name=pdata["full_name"],
                email=pdata["email"],
                phone=pdata["user_phone"],
                password_hash=get_password_hash("Provider@12345"),
                role=UserRole.PROVIDER,
                is_active=True,
            )
            db.add(user)
            db.flush()

        provider = db.query(ServiceProvider).filter(ServiceProvider.user_id == user.id).first()
        if not provider:
            cat = category_map[pdata["category_slug"]]
            provider = ServiceProvider(
                provider_code=generate_unique_provider_code(
                    db, "MP", pdata["city"], cat.slug
                ),
                user_id=user.id,
                category_id=cat.id,
                business_name=pdata["business_name"],
                description=pdata["description"],
                experience_years=pdata["experience_years"],
                visiting_charge=pdata["visiting_charge"],
                phone=pdata["phone"],
                email=pdata["email"],
                address=pdata["address"],
                locality=pdata["locality"],
                city=pdata["city"],
                district=pdata["district"],
                state="MP",
                pincode=pdata["pincode"],
                latitude=pdata["latitude"],
                longitude=pdata["longitude"],
                working_hours=pdata["working_hours"],
                availability=pdata["availability"],
                verification_status=pdata["verification_status"],
                verified_at=(
                    datetime.now(timezone.utc)
                    if pdata["verification_status"] == VerificationStatus.VERIFIED
                    else None
                ),
                verification_expires_at=(
                    datetime.now(timezone.utc) + timedelta(days=365)
                    if pdata["verification_status"] == VerificationStatus.VERIFIED
                    else None
                ),
                is_active=True,
            )
            db.add(provider)
            db.flush()

            # Create verification request record for non-unverified providers
            if pdata["verification_status"] == VerificationStatus.PENDING_VERIFICATION:
                db.add(
                    VerificationRequest(
                        provider_id=provider.id,
                        description=f"Requesting demo verification for {pdata['business_name']} in {pdata['city']}.",
                        reference_number=f"YD-REF-{1000 + idx}",
                        additional_info="Local shop address and contact number confirmed in demo dataset.",
                        status=VerificationStatus.PENDING_VERIFICATION,
                    )
                )
            elif pdata["verification_status"] == VerificationStatus.VERIFIED:
                db.add(
                    VerificationRequest(
                        provider_id=provider.id,
                        description=f"Demo verification record for {pdata['business_name']}.",
                        reference_number=f"YD-REF-{1000 + idx}",
                        status=VerificationStatus.VERIFIED,
                        admin_remarks="Approved in demo seed data.",
                        reviewed_by=admin.id,
                        reviewed_at=datetime.now(timezone.utc),
                    )
                )
            elif pdata["verification_status"] == VerificationStatus.REJECTED:
                db.add(
                    VerificationRequest(
                        provider_id=provider.id,
                        description=f"Demo verification record for {pdata['business_name']}.",
                        reference_number=f"YD-REF-{1000 + idx}",
                        status=VerificationStatus.REJECTED,
                        admin_remarks="Incomplete business address details. Please update and re-submit.",
                        reviewed_by=admin.id,
                        reviewed_at=datetime.now(timezone.utc),
                    )
                )

        seeded_providers.append(provider)

    db.flush()

    # 5. Seed Reviews (only if no reviews exist yet)
    sample_comments = [
        (5, "Very punctual and diagnosed the issue quickly. Transparent visiting charge."),
        (5, "Polite technician, neat work, and explained everything clearly."),
        (4, "Good service overall. Arrived on time and fixed the problem in one visit."),
        (5, "Highly recommended! Fair pricing and clean execution."),
        (4, "Responsive on call and resolved the issue without unnecessary part replacements."),
    ]
    existing_reviews_count = db.query(Review).count()
    if existing_reviews_count == 0:
        for i, provider in enumerate(seeded_providers):
            # Add 2-3 reviews for verified providers, 1 for some others
            num_reviews = 3 if provider.verification_status == VerificationStatus.VERIFIED else (1 if i % 2 == 0 else 0)
            for j in range(min(num_reviews, len(citizens))):
                rating, comment = sample_comments[(i + j) % len(sample_comments)]
                db.add(
                    Review(
                        provider_id=provider.id,
                        citizen_id=citizens[j].id,
                        rating=rating,
                        comment=comment,
                    )
                )
        db.flush()

    # Backfill provider_code for any existing providers without one
    for provider in seeded_providers:
        if not provider.provider_code:
            cat_slug = provider.category.slug if provider.category else "serv"
            provider.provider_code = generate_unique_provider_code(
                db, provider.state or "MP", provider.city, cat_slug
            )
            db.flush()

    # 6. Seed Pan-India Providers: 3 providers per (94 Cities x 10 Categories) = 2,820+ providers
    existing_city_cat_counts: dict[tuple[str, int], int] = {}
    for c_name, cat_id in db.query(ServiceProvider.city, ServiceProvider.category_id).all():
        key = (c_name.lower(), cat_id)
        existing_city_cat_counts[key] = existing_city_cat_counts.get(key, 0) + 1

    existing_emails = {row[0] for row in db.query(User.email).all()}
    existing_phones = {row[0] for row in db.query(User.phone).all()}
    existing_codes = {
        row[0]
        for row in db.query(ServiceProvider.provider_code).all()
        if row[0]
    }
    shared_provider_hash = get_password_hash("Provider@12345")

    surnames = [
        "Sharma", "Patel", "Verma", "Nair", "Kulkarni",
        "Gupta", "Singh", "Rao", "Das", "Mehta",
        "Joshi", "Reddy", "Iyer", "Chauhan", "Bansal",
        "Tiwari", "Kapoor", "Malhotra", "Chatterjee", "Pillai",
    ]
    brand_suffixes = ["Services", "Care Hub", "Solutions", "Experts", "Associates"]
    localities = [
        "Central Market", "Civil Lines", "Station Road", "Gandhi Nagar",
        "Shastri Nagar", "Model Town", "Sector 4", "MG Road",
        "Subhash Chowk", "Nehru Colony",
    ]
    locality_offsets = [
        (0.008, -0.012),
        (-0.025, 0.018),
        (0.032, 0.024),
        (-0.018, -0.034),
        (0.041, -0.022),
        (-0.038, 0.009),
        (0.015, 0.042),
        (-0.006, 0.028),
        (0.029, -0.038),
        (-0.044, -0.015),
    ]
    ver_cycle = [
        VerificationStatus.VERIFIED,
        VerificationStatus.VERIFIED,
        VerificationStatus.PENDING_VERIFICATION,
        VerificationStatus.UNVERIFIED,
        VerificationStatus.VERIFIED,
        VerificationStatus.REJECTED,
        VerificationStatus.VERIFIED,
        VerificationStatus.PENDING_VERIFICATION,
        VerificationStatus.UNVERIFIED,
        VerificationStatus.REVOKED,
    ]
    avail_cycle = [
        AvailabilityStatus.AVAILABLE,
        AvailabilityStatus.AVAILABLE,
        AvailabilityStatus.AVAILABLE,
        AvailabilityStatus.BUSY,
        AvailabilityStatus.ON_LEAVE,
    ]
    review_templates = [
        (5, "Very punctual, transparent pricing, and neat workmanship.", "Punctual, Fair Pricing"),
        (5, "Resolved the issue quickly on the first visit. Highly recommended!", "Quality Work, Polite"),
        (4, "Good service overall. Arrived within the promised time slot.", "Punctual, Clean Execution"),
        (3, "Work was completed, though it took a bit longer than expected.", "Fair Pricing"),
        (2, "Average experience; had to follow up once for minor adjustment.", "Polite"),
        (1, "Technician arrived late and visiting charge was higher than discussed.", None),
    ]

    from app.utils.geo import build_provider_code_prefix

    phone_counter = 9100000000
    now_utc = datetime.now(timezone.utc)
    prefix_next_seq: dict[str, int] = {}
    for code in existing_codes:
        parts = code.rsplit("-", 1)
        if len(parts) == 2 and parts[1].isdigit():
            prefix_next_seq[parts[0]] = max(prefix_next_seq.get(parts[0], 0), int(parts[1]))

    pending_users: list[User] = []
    pending_prov_specs: list[dict] = []

    target_per_city_cat = 3
    for city_idx, (city_name, city_code, state_code, state_name, base_lat, base_lon) in enumerate(
        INDIA_MAJOR_CITIES
    ):
        for cat_idx, (cat_name, cat_slug, _desc, _icon) in enumerate(CATEGORIES):
            cat = category_map[cat_slug]
            key = (city_name.lower(), cat.id)
            current_count = existing_city_cat_counts.get(key, 0)
            needed = max(0, target_per_city_cat - current_count)

            for slot in range(needed):
                combo_idx = (city_idx * len(CATEGORIES) + cat_idx) * 3 + current_count + slot
                email = f"demo.{state_code.lower()}.{city_code.lower()}.{cat_slug}.{combo_idx}@yellowdiary.local"
                while email in existing_emails:
                    combo_idx += 1
                    email = f"demo.{state_code.lower()}.{city_code.lower()}.{cat_slug}.{combo_idx}@yellowdiary.local"
                existing_emails.add(email)

                phone_counter += 1
                while str(phone_counter) in existing_phones:
                    phone_counter += 1
                phone_str = str(phone_counter)
                existing_phones.add(phone_str)

                surname = surnames[combo_idx % len(surnames)]
                suffix = brand_suffixes[(combo_idx + slot) % len(brand_suffixes)]
                owner_name = f"{surname} {cat_name.split()[0]} Pro"
                user = User(
                    full_name=owner_name,
                    email=email,
                    phone=phone_str,
                    password_hash=shared_provider_hash,
                    role=UserRole.PROVIDER,
                    is_active=True,
                )
                pending_users.append(user)

                code_prefix = build_provider_code_prefix(state_code, city_name, cat_slug)
                seq = prefix_next_seq.get(code_prefix, 0) + 1
                while f"{code_prefix}-{seq:04d}" in existing_codes:
                    seq += 1
                prefix_next_seq[code_prefix] = seq
                p_code = f"{code_prefix}-{seq:04d}"
                existing_codes.add(p_code)

                ver_status = ver_cycle[combo_idx % len(ver_cycle)]
                avail_status = avail_cycle[combo_idx % len(avail_cycle)]
                loc_idx = (city_idx + cat_idx + slot * 3) % len(localities)
                locality = localities[loc_idx]
                lat_offset, lon_offset = locality_offsets[loc_idx]

                pending_prov_specs.append(
                    {
                        "user": user,
                        "provider_code": p_code,
                        "category_id": cat.id,
                        "business_name": f"{city_name} {surname} {cat_name} {suffix}",
                        "description": (
                            f"Demo listing: Trusted {cat_name.lower()} services in {locality}, "
                            f"{city_name} ({state_name}). Transparent visiting charges and doorstep support."
                        ),
                        "experience_years": 2 + (combo_idx % 16),
                        "visiting_charge": float(149 + (combo_idx % 8) * 50),
                        "phone": phone_str,
                        "email": email,
                        "address": f"Shop {10 + (combo_idx % 90)}, {locality}",
                        "locality": locality,
                        "city": city_name,
                        "district": city_name,
                        "state": state_code,
                        "pincode": f"{400000 + (city_idx * 101 + cat_idx + slot) % 499999:06d}",
                        "latitude": round(base_lat + lat_offset, 6),
                        "longitude": round(base_lon + lon_offset, 6),
                        "availability": avail_status,
                        "verification_status": ver_status,
                        "combo_idx": combo_idx,
                    }
                )

    if pending_users:
        db.add_all(pending_users)
        db.flush()

    newly_created_providers: list[tuple[ServiceProvider, int]] = []
    new_provider_objs: list[ServiceProvider] = []
    for spec in pending_prov_specs:
        ver_status = spec["verification_status"]
        prov = ServiceProvider(
            provider_code=spec["provider_code"],
            user_id=spec["user"].id,
            category_id=spec["category_id"],
            business_name=spec["business_name"],
            description=spec["description"],
            experience_years=spec["experience_years"],
            visiting_charge=spec["visiting_charge"],
            phone=spec["phone"],
            email=spec["email"],
            address=spec["address"],
            locality=spec["locality"],
            city=spec["city"],
            district=spec["district"],
            state=spec["state"],
            pincode=spec["pincode"],
            latitude=spec["latitude"],
            longitude=spec["longitude"],
            working_hours="8:30 AM - 8:30 PM",
            availability=spec["availability"],
            verification_status=ver_status,
            verified_at=now_utc if ver_status == VerificationStatus.VERIFIED else None,
            verification_expires_at=(
                now_utc + timedelta(days=365)
                if ver_status == VerificationStatus.VERIFIED
                else None
            ),
            is_active=True,
        )
        new_provider_objs.append(prov)
        newly_created_providers.append((prov, spec["combo_idx"]))

    if new_provider_objs:
        db.add_all(new_provider_objs)
        db.flush()

    # Add verification requests for newly created non-unverified providers
    ver_reqs_to_add = []
    for prov, _combo_idx in newly_created_providers:
        if prov.verification_status != VerificationStatus.UNVERIFIED:
            ver_reqs_to_add.append(
                VerificationRequest(
                    provider_id=prov.id,
                    description=f"Demo KYC verification for {prov.business_name} in {prov.city}.",
                    reference_number=f"KYC-{prov.provider_code}",
                    id_proof_type="Masked Aadhaar",
                    status=prov.verification_status,
                    admin_remarks=(
                        "Approved in pan-India demo dataset."
                        if prov.verification_status == VerificationStatus.VERIFIED
                        else "Address proof unclear; please re-upload."
                        if prov.verification_status == VerificationStatus.REJECTED
                        else "Badge revoked in demo audit."
                        if prov.verification_status == VerificationStatus.REVOKED
                        else None
                    ),
                    reviewed_by=(
                        admin.id
                        if prov.verification_status != VerificationStatus.PENDING_VERIFICATION
                        else None
                    ),
                    reviewed_at=(
                        now_utc
                        if prov.verification_status != VerificationStatus.PENDING_VERIFICATION
                        else None
                    ),
                )
            )
    if ver_reqs_to_add:
        db.add_all(ver_reqs_to_add)

    # Ensure EVERY provider in the database has at least 5 reviews (5-6 distinct citizen reviews)
    existing_reviews_by_provider: dict[int, set[int]] = {}
    for pid, cid in db.query(Review.provider_id, Review.citizen_id).filter(Review.is_deleted.is_(False)).all():
        existing_reviews_by_provider.setdefault(pid, set()).add(cid)

    reviews_to_add = []
    for idx_p, prov in enumerate(db.query(ServiceProvider).all()):
        existing_cids = existing_reviews_by_provider.get(prov.id, set())
        target_reviews = 5 + (idx_p % 2)  # 5 or 6 reviews per provider
        if len(existing_cids) >= target_reviews:
            continue
        for j, citizen in enumerate(citizens):
            if len(existing_cids) >= target_reviews:
                break
            if citizen.id in existing_cids:
                continue
            tmpl_idx = (idx_p + j) % len(review_templates)
            rating_val, comment_txt, tags_txt = review_templates[tmpl_idx]
            reviews_to_add.append(
                Review(
                    provider_id=prov.id,
                    citizen_id=citizen.id,
                    rating=rating_val,
                    comment=comment_txt,
                    tags=tags_txt,
                    provider_reply=(
                        "Thank you for choosing our service!"
                        if j == 0 and rating_val >= 4
                        else None
                    ),
                    replied_at=now_utc if (j == 0 and rating_val >= 4) else None,
                    is_flagged=(rating_val == 1 and idx_p % 10 == 0),
                )
            )
            existing_cids.add(citizen.id)

    if reviews_to_add:
        db.add_all(reviews_to_add)
    db.flush()

    # Fast batch recalculation of avg_rating, review_count, weighted_score for all providers
    platform_avg = float(
        db.query(func.coalesce(func.avg(Review.rating), 0.0))
        .filter(Review.is_deleted.is_(False))
        .scalar()
        or 0.0
    )
    stats_rows = (
        db.query(
            Review.provider_id,
            func.count(Review.id),
            func.coalesce(func.avg(Review.rating), 0.0),
        )
        .filter(Review.is_deleted.is_(False))
        .group_by(Review.provider_id)
        .all()
    )
    stats_map = {pid: (int(cnt), float(avg)) for pid, cnt, avg in stats_rows}
    m = 5
    for prov in db.query(ServiceProvider).all():
        v, r = stats_map.get(prov.id, (0, 0.0))
        prov.review_count = v
        prov.avg_rating = round(r, 2)
        prov.weighted_score = (
            round((v / (v + m)) * r + (m / (v + m)) * platform_avg, 3) if v > 0 else 0.0
        )

    db.commit()


def main() -> None:
    init_db()
    db = SessionLocal()
    try:
        seed_database(db)
        print("Yellow Diary database seeded successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
