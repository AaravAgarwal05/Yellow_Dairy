import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import {
  Circle,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import type { Provider } from "../../types";
import { DEFAULT_MP_CENTER } from "../../utils/constants";
import { formatINR } from "../../utils/cn";
import { VerificationBadge } from "../common/UI";

function createProviderPin(isVerified: boolean) {
  const bg = isVerified ? "#21865B" : "#34363A";
  const ring = isVerified ? "#F5C542" : "#FFFFFF";
  const label = isVerified ? "✓" : "•";
  return L.divIcon({
    className: "yd-custom-pin",
    html: `<div style="width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${bg};border:2.5px solid ${ring};display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,0.35);">
      <span style="transform:rotate(45deg);color:#fff;font-size:13px;font-weight:700;">${label}</span>
    </div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -28],
  });
}

function createClusterPin(count: number) {
  return L.divIcon({
    className: "yd-cluster-pin",
    html: `<div style="width:38px;height:38px;border-radius:50%;background:#F5C542;color:#202124;border:3px solid #202124;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;box-shadow:0 3px 10px rgba(0,0,0,0.35);">${count}</div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });
}

function createUserLocationPin() {
  return L.divIcon({
    className: "yd-user-pin",
    html: `<div style="width:16px;height:16px;border-radius:50%;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 0 0 4px rgba(37,99,235,0.25);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

function MapRecenter({
  center,
  zoom,
  statePoints,
  cityCenter,
  viewKey,
}: {
  center: [number, number];
  zoom: number;
  statePoints?: [number, number][] | null;
  cityCenter?: [number, number] | null;
  viewKey: string;
}) {
  const map = useMap();
  const lastKeyRef = useRef<string>("");

  useEffect(() => {
    if (lastKeyRef.current === viewKey) return;
    lastKeyRef.current = viewKey;

    if (cityCenter) {
      map.flyTo(cityCenter, 12, { duration: 1.0 });
    } else if (statePoints && statePoints.length > 1) {
      map.flyToBounds(L.latLngBounds(statePoints), {
        padding: [60, 60],
        maxZoom: 8,
        duration: 1.0,
      });
    } else if (statePoints && statePoints.length === 1) {
      map.flyTo(statePoints[0], 8, { duration: 1.0 });
    } else {
      map.flyTo(center, zoom, { duration: 0.9 });
    }
  }, [viewKey, center, zoom, statePoints, cityCenter, map]);
  return null;
}

export interface MapBounds {
  min_lat: number;
  max_lat: number;
  min_lon: number;
  max_lon: number;
}

function BoundsWatcher({
  onBoundsMoved,
  onZoomChange,
}: {
  onBoundsMoved?: (bounds: MapBounds) => void;
  onZoomChange: (zoom: number) => void;
}) {
  const map = useMapEvents({
    moveend() {
      onZoomChange(map.getZoom());
      if (onBoundsMoved) {
        const b = map.getBounds();
        onBoundsMoved({
          min_lat: b.getSouth(),
          max_lat: b.getNorth(),
          min_lon: b.getWest(),
          max_lon: b.getEast(),
        });
      }
    },
    zoomend() {
      onZoomChange(map.getZoom());
    },
  });
  return null;
}

function ClusterMarker({
  lat,
  lon,
  items,
}: {
  lat: number;
  lon: number;
  items: Provider[];
}) {
  const map = useMap();
  return (
    <Marker
      position={[lat, lon]}
      icon={createClusterPin(items.length)}
      eventHandlers={{
        click: () => {
          map.flyTo([lat, lon], Math.min(16, map.getZoom() + 2), { duration: 0.6 });
        },
      }}
    />
  );
}

export function ProviderMap({
  providers,
  center = DEFAULT_MP_CENTER,
  zoom = 5,
  userLocation,
  heightClass = "h-[480px]",
  onBoundsMoved,
  focusState,
  focusCity,
  statePoints,
  cityCenter,
}: {
  providers: Provider[];
  center?: [number, number];
  zoom?: number;
  userLocation?: [number, number] | null;
  heightClass?: string;
  onBoundsMoved?: (bounds: MapBounds) => void;
  focusState?: string;
  focusCity?: string;
  statePoints?: [number, number][] | null;
  cityCenter?: [number, number] | null;
}) {
  const [currentZoom, setCurrentZoom] = useState(zoom);

  // Compute state centroid for the raised state highlight zone
  const stateCentroid: [number, number] | null =
    focusState && statePoints && statePoints.length > 0
      ? [
          statePoints.reduce((s, p) => s + p[0], 0) / statePoints.length,
          statePoints.reduce((s, p) => s + p[1], 0) / statePoints.length,
        ]
      : null;

  // Cluster providers only when > 40 pins and zoomed out
  const shouldCluster = providers.length > 40 && currentZoom < 11;
  const gridStep = currentZoom <= 7 ? 0.6 : currentZoom <= 9 ? 0.25 : 0.08;

  const clusters: { key: string; lat: number; lon: number; items: Provider[] }[] = [];
  if (shouldCluster) {
    const buckets = new Map<string, Provider[]>();
    for (const p of providers) {
      const key = `${Math.round(p.latitude / gridStep)}:${Math.round(p.longitude / gridStep)}`;
      const arr = buckets.get(key) || [];
      arr.push(p);
      buckets.set(key, arr);
    }
    for (const [key, items] of buckets.entries()) {
      const avgLat = items.reduce((s, p) => s + p.latitude, 0) / items.length;
      const avgLon = items.reduce((s, p) => s + p.longitude, 0) / items.length;
      clusters.push({ key, lat: avgLat, lon: avgLon, items });
    }
  }

  const viewKey = `${focusState || ""}|${focusCity || ""}|${
    userLocation ? userLocation.join(",") : ""
  }|${statePoints?.length || 0}`;

  return (
    <div className={`w-full ${heightClass} rounded-xl overflow-hidden border border-gray-200 dark:border-white/15 shadow-sm relative`}>
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={true} className="w-full h-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapRecenter
          center={center}
          zoom={zoom}
          statePoints={statePoints}
          cityCenter={cityCenter}
          viewKey={viewKey}
        />
        <BoundsWatcher onBoundsMoved={onBoundsMoved} onZoomChange={setCurrentZoom} />

        {stateCentroid && (
          <Circle
            key={`state-zone-${focusState}`}
            center={stateCentroid}
            radius={140000}
            pathOptions={{
              color: "#F5C542",
              weight: 3,
              fillColor: "#F5C542",
              fillOpacity: 0.12,
              className: "yd-raised-zone",
            }}
          />
        )}

        {focusCity && cityCenter && (
          <Circle
            key={`city-zone-${focusCity}`}
            center={cityCenter}
            radius={12000}
            pathOptions={{
              color: "#21865B",
              weight: 3,
              fillColor: "#F5C542",
              fillOpacity: 0.22,
              className: "yd-raised-zone",
            }}
          />
        )}

        {userLocation && (
          <Marker position={userLocation} icon={createUserLocationPin()}>
            <Popup>
              <div className="text-xs font-semibold text-charcoal">Your Location</div>
            </Popup>
          </Marker>
        )}

        {shouldCluster
          ? clusters.map((c) =>
              c.items.length > 1 ? (
                <ClusterMarker key={c.key} lat={c.lat} lon={c.lon} items={c.items} />
              ) : (
                <Marker
                  key={c.items[0].id}
                  position={[c.items[0].latitude, c.items[0].longitude]}
                  icon={createProviderPin(c.items[0].verification_status === "VERIFIED")}
                >
                  <Popup>
                    <div className="min-w-[210px] space-y-2 p-0.5 text-charcoal dark:text-gray-100">
                      <h4 className="font-bold text-charcoal dark:text-white text-sm leading-tight">
                        {c.items[0].business_name}
                      </h4>
                      <p className="text-xs text-gray-600 dark:text-gray-300 m-0">
                        {c.items[0].category?.name ?? "Service"} • {c.items[0].locality}, {c.items[0].city}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <VerificationBadge status={c.items[0].verification_status} />
                        <span className="text-xs font-semibold text-charcoal dark:text-gray-100">
                          ★ {c.items[0].avg_rating.toFixed(1)} ({c.items[0].review_count})
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1.5 border-t border-gray-100 dark:border-white/10">
                        <span className="text-xs font-bold text-charcoal dark:text-white">
                          {formatINR(c.items[0].visiting_charge)}
                        </span>
                        <Link
                          to={`/providers/${c.items[0].provider_code || c.items[0].id}`}
                          className="text-xs font-semibold text-charcoal bg-primary px-2.5 py-1 rounded-md hover:bg-[#eab832]"
                        >
                          View Profile
                        </Link>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              )
            )
          : providers.map((p) => {
              const isVerified = p.verification_status === "VERIFIED";
              return (
                <Marker
                  key={p.id}
                  position={[p.latitude, p.longitude]}
                  icon={createProviderPin(isVerified)}
                >
                  <Popup>
                    <div className="min-w-[210px] space-y-2 p-0.5 text-charcoal dark:text-gray-100">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-bold text-charcoal dark:text-white text-sm leading-tight">
                          {p.business_name}
                        </h4>
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-300 m-0">
                        {p.category?.name ?? "Service"} • {p.locality}, {p.city}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <VerificationBadge status={p.verification_status} />
                        <span className="text-xs font-semibold text-charcoal dark:text-gray-100">
                          ★ {p.avg_rating.toFixed(1)} ({p.review_count})
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1.5 border-t border-gray-100 dark:border-white/10">
                        <span className="text-xs font-bold text-charcoal dark:text-white">
                          {formatINR(p.visiting_charge)}
                        </span>
                        <Link
                          to={`/providers/${p.provider_code || p.id}`}
                          className="text-xs font-semibold text-charcoal bg-primary px-2.5 py-1 rounded-md hover:bg-[#eab832]"
                        >
                          View Profile
                        </Link>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
      </MapContainer>
    </div>
  );
}

function ClickHandler({ onSelect }: { onSelect: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onSelect(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    },
  });
  return null;
}

export function LocationPickerMap({
  latitude,
  longitude,
  onChange,
}: {
  latitude: number;
  longitude: number;
  onChange: (lat: number, lng: number) => void;
}) {
  const position: [number, number] = [latitude, longitude];
  return (
    <div className="w-full h-64 rounded-xl overflow-hidden border border-gray-300 dark:border-white/15">
      <MapContainer center={position} zoom={12} className="w-full h-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapRecenter center={position} zoom={12} viewKey={`${latitude},${longitude}`} />
        <ClickHandler onSelect={onChange} />
        <Marker position={position} icon={createProviderPin(true)} />
      </MapContainer>
    </div>
  );
}
