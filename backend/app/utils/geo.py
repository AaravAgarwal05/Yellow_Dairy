import math
import re


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great-circle distance between two points on Earth in kilometers."""
    r = 6371.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(d_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(r * c, 2)


INDIAN_PHONE_REGEX = re.compile(r"^(?:\+91[\-\s]?)?[6-9]\d{9}$")
PINCODE_REGEX = re.compile(r"^\d{6}$")


def normalize_indian_phone(phone: str) -> str:
    digits = re.sub(r"\D", "", phone)
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    return digits


from app.db.india_locations_data import INDIA_MAJOR_CITIES, INDIA_STATES

CITY_CODES = {city.lower(): code for city, code, *_ in INDIA_MAJOR_CITIES}
STATE_NAME_TO_CODE = {name.lower(): code for code, name in INDIA_STATES}
STATE_CODES_SET = {code for code, _ in INDIA_STATES}

CATEGORY_CODES = {
    "electrician": "ELEC",
    "plumber": "PLMB",
    "carpenter": "CARP",
    "ac-repair": "ACRP",
    "appliance-repair": "APPL",
    "painter": "PNTG",
    "cleaning": "CLNG",
    "mechanic": "MECH",
    "ro-repair": "RORP",
    "pest-control": "PEST",
}


def build_provider_code_prefix(state: str, city: str, category_slug: str) -> str:
    raw_state = (state or "MP").strip()
    if raw_state.upper() in STATE_CODES_SET:
        st_clean = raw_state.upper()
    else:
        st_clean = STATE_NAME_TO_CODE.get(
            raw_state.lower(),
            re.sub(r"[^A-Za-z]", "", raw_state).upper()[:2] or "IN",
        )

    city_key = city.strip().lower()
    city_code = CITY_CODES.get(city_key)
    if not city_code:
        letters = re.sub(r"[^A-Za-z]", "", city_key).upper()
        city_code = (letters[:3] or "CTY").ljust(3, "X")

    cat_key = category_slug.strip().lower()
    cat_code = CATEGORY_CODES.get(cat_key)
    if not cat_code:
        letters = re.sub(r"[^A-Za-z0-9]", "", cat_key).upper()
        cat_code = (letters[:4] or "SERV").ljust(4, "X")

    return f"{st_clean}-{city_code}-{cat_code}"
