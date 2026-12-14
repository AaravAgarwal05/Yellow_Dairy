# Geospatial Search & Interactive Maps

Yellow Diary uses **Leaflet**, **React Leaflet**, and **OpenStreetMap** tiles (zero paid API keys required), paired with Python Haversine distance calculations and SQL bounding-box queries.

---

## 1. 3-Tier Hierarchical Map Discovery (`/explore?view=map`)

To keep the map readable at every zoom level across 940+ providers:

```mermaid
flowchart LR
    A["India View (Default)\nZoom 5 • 36 Pins\n(1 top-rated provider per State)"] -->|"Select State (e.g. MH)"| B["State View\nAnimated flyToBounds + Raised Zone\n(1 top verified provider per City)"]
    B -->|"Select City (e.g. Mumbai)"| C["City View\nAnimated flyTo Zoom 12 + Raised Halo\n(Top 30 providers across localities)"]
```

- **Backend Endpoint**: `GET /api/v1/providers/map-hierarchy` supports `q`, `state`, `city`, `category_id`, `min_rating`, `verified_only`, `availability`, and `max_charge`.
- **Raised Animated Zones**: Selected states and cities render an elevated Leaflet `<Circle>` with the `.yd-raised-zone` CSS animation (`index.css`) and drop shadow.
- **Free Zoom & Pan**: `MapRecenter` tracks a `viewKey` ref (`focusState | focusCity | userLocation`) so `flyTo` / `flyToBounds` only fires when the user changes location filters—never fighting manual zoom or pan (`scrollWheelZoom={true}`).

---

## 2. Bounding-Box & Radius Search

- **Search This Area (`GET /api/v1/providers/bounds`)**: Panning or zooming the map triggers `BoundsWatcher`, surfacing a **"Search This Area"** button that queries providers inside `[min_lat, max_lat] × [min_lon, max_lon]`.
- **Radius Filtering**: On `/explore`, users can select `2 km`, `5 km`, `10 km`, `25 km`, or `50 km` using either browser GPS (`navigator.geolocation`) or the selected city's center coordinates.
- **Haversine Formula (`app/utils/geo.py`)**: Calculates exact great-circle distance in kilometers (`R = 6371.0 km`) and supports `sort_by=nearest`.
- **Marker Clustering**: When `> 40` pins are rendered at `zoom < 11`, `ProviderMap` groups nearby pins into clickable cluster badges (`yd-cluster-pin`) that zoom in smoothly on click.

---

## 3. Immersive Fullscreen Service Map & Live ETA

On any Provider Details page (`/providers/:ref`), clicking **Enlarge Map & ETA** opens `ImmersiveProviderMapModal.tsx` (rendered via React `createPortal` into `document.body` at `z-[100]`):
- **Live GPS & Animated Route**: Clicking **Get My Location & ETA** captures `navigator.geolocation`, flies the camera to fit both markers (`flyToBounds`), and draws an animated dashed polyline (`yd-animated-route`).
- **Distance & ETA**: Computes Haversine distance (`km`) and estimated city arrival time (`~28 km/h` average speed + `2 min` buffer).
- **Floating Info Card**: Displays rating, availability, address, working hours, visiting charge (INR), and direct **Call** / **WhatsApp** actions.

---

## 4. Provider GPS Onboarding

In `ProviderProfileFormPage.tsx`, providers can set their location in three ways:
1. **Use Current GPS Location**: Captures high-accuracy GPS coordinates (`enableHighAccuracy: true`) and performs a best-effort Nominatim reverse-geocode lookup to pre-fill street address, locality, city, and pincode.
2. **State → Major City Preset**: Selecting a State & Major City auto-centers the `LocationPickerMap` on that city.
3. **Interactive Map Click**: Clicking anywhere on the embedded Leaflet map pins exact `latitude` and `longitude` coordinates.
