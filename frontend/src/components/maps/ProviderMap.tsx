import { useEffect } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import {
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

function createUserLocationPin() {
  return L.divIcon({
    className: "yd-user-pin",
    html: `<div style="width:16px;height:16px;border-radius:50%;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 0 0 4px rgba(37,99,235,0.25);"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

function MapRecenter({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
}

export function ProviderMap({
  providers,
  center = DEFAULT_MP_CENTER,
  zoom = 7,
  userLocation,
  heightClass = "h-[480px]",
}: {
  providers: Provider[];
  center?: [number, number];
  zoom?: number;
  userLocation?: [number, number] | null;
  heightClass?: string;
}) {
  return (
    <div className={`w-full ${heightClass} rounded-xl overflow-hidden border border-gray-200 shadow-sm relative`}>
      <MapContainer center={center} zoom={zoom} className="w-full h-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapRecenter center={center} zoom={zoom} />

        {userLocation && (
          <Marker position={userLocation} icon={createUserLocationPin()}>
            <Popup>
              <div className="text-xs font-semibold text-charcoal">Your Location</div>
            </Popup>
          </Marker>
        )}

        {providers.map((p) => {
          const isVerified = p.verification_status === "VERIFIED";
          return (
            <Marker
              key={p.id}
              position={[p.latitude, p.longitude]}
              icon={createProviderPin(isVerified)}
            >
              <Popup>
                <div className="min-w-[210px] space-y-2 p-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-bold text-charcoal text-sm leading-tight">
                      {p.business_name}
                    </h4>
                  </div>
                  <p className="text-xs text-gray-600 m-0">
                    {p.category?.name ?? "Service"} • {p.locality}, {p.city}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <VerificationBadge status={p.verification_status} />
                    <span className="text-xs font-semibold text-charcoal">
                      ★ {p.avg_rating.toFixed(1)} ({p.review_count})
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-gray-100">
                    <span className="text-xs font-bold text-charcoal">
                      {formatINR(p.visiting_charge)}
                    </span>
                    <Link
                      to={`/providers/${p.id}`}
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
    <div className="w-full h-64 rounded-xl overflow-hidden border border-gray-300">
      <MapContainer center={position} zoom={12} className="w-full h-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapRecenter center={position} zoom={12} />
        <ClickHandler onSelect={onChange} />
        <Marker position={position} icon={createProviderPin(true)} />
      </MapContainer>
    </div>
  );
}
