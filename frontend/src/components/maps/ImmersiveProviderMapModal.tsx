import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import L from "leaflet";
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import { toast } from "sonner";
import {
  Clock,
  Crosshair,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Timer,
  X,
} from "lucide-react";
import type { Provider } from "../../types";
import { formatINR, formatWhatsAppUrl } from "../../utils/cn";
import {
  AvailabilityBadge,
  Button,
  CategoryIcon,
  StarRating,
  VerificationBadge,
} from "../common/UI";

function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

function formatEta(distanceKm: number): string {
  // Estimate city travel at ~28 km/h + 2 min traffic buffer
  const minutes = Math.max(2, Math.round((distanceKm / 28) * 60 + 2));
  if (minutes < 60) return `~${minutes} mins`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem > 0 ? `~${hrs} hr ${rem} min` : `~${hrs} hr`;
}

function createPulsingProviderIcon(isVerified: boolean) {
  const bg = isVerified ? "#21865B" : "#34363A";
  const ring = isVerified ? "#F5C542" : "#FFFFFF";
  return L.divIcon({
    className: "yd-immersive-pin",
    html: `<div style="position:relative;width:36px;height:36px;display:flex;align-items:center;justify-content:center;">
      <span style="position:absolute;width:36px;height:36px;border-radius:50%;background:${bg};opacity:0.25;animation:ping 1.8s cubic-bezier(0,0,0.2,1) infinite;"></span>
      <div style="width:28px;height:28px;border-radius:50%;background:${bg};border:3px solid ${ring};display:flex;align-items:center;justify-content:center;box-shadow:0 4px 10px rgba(0,0,0,0.4);color:#fff;font-size:13px;font-weight:800;">${
      isVerified ? "✓" : "•"
    }</div>
    </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -18],
  });
}

function createLiveUserIcon() {
  return L.divIcon({
    className: "yd-live-user-pin",
    html: `<div style="position:relative;width:24px;height:24px;display:flex;align-items:center;justify-content:center;">
      <span style="position:absolute;width:24px;height:24px;border-radius:50%;background:#2563EB;opacity:0.3;animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></span>
      <div style="width:14px;height:14px;border-radius:50%;background:#2563EB;border:3px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>
    </div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

function AnimatedCameraController({
  providerPos,
  userPos,
}: {
  providerPos: [number, number];
  userPos: [number, number] | null;
}) {
  const map = useMap();

  useEffect(() => {
    setTimeout(() => map.invalidateSize(), 150);
  }, [map]);

  useEffect(() => {
    if (userPos) {
      const bounds = L.latLngBounds([providerPos, userPos]);
      map.flyToBounds(bounds, {
        padding: [80, 80],
        maxZoom: 15,
        duration: 1.2,
      });
    } else {
      map.flyTo(providerPos, 15, { duration: 1.0 });
    }
  }, [map, providerPos, userPos]);

  return null;
}

export function ImmersiveProviderMapModal({
  open,
  provider,
  onClose,
}: {
  open: boolean;
  provider: Provider;
  onClose: () => void;
}) {
  const [userPos, setUserPos] = useState<[number, number] | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const providerPos: [number, number] = [provider.latitude, provider.longitude];
  const distanceKm = userPos
    ? haversineDistanceKm(userPos[0], userPos[1], provider.latitude, provider.longitude)
    : null;
  const etaText = distanceKm !== null ? formatEta(distanceKm) : null;

  const handleGetLiveLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos([pos.coords.latitude, pos.coords.longitude]);
        setLocating(false);
        toast.success("Live location detected! Distance & ETA updated.");
      },
      () => {
        setLocating(false);
        toast.error("Could not access your location. Please allow location permission.");
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] w-screen h-screen bg-charcoal flex flex-col">
      {/* Top Bar */}
      <div className="bg-charcoal/95 text-white border-b border-white/10 px-4 sm:px-6 py-3 flex items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-primary text-charcoal flex items-center justify-center shrink-0">
            <CategoryIcon name={provider.category?.icon_name} className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-bold text-base sm:text-lg truncate">
                {provider.business_name}
              </h2>
              <VerificationBadge status={provider.verification_status} />
            </div>
            <p className="text-xs text-gray-300 truncate">
              {provider.locality}, {provider.city}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={handleGetLiveLocation}
            disabled={locating}
          >
            <Crosshair className="w-4 h-4" />
            {locating ? "Locating..." : userPos ? "Refresh My Location" : "Get My Location & ETA"}
          </Button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close fullscreen map"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Fullscreen Map Canvas */}
      <div className="relative flex-1 min-h-0 w-full">
        <div className="absolute inset-0">
          <MapContainer
            center={providerPos}
            zoom={14}
            style={{ width: "100%", height: "100%" }}
            zoomControl={true}
          >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <AnimatedCameraController providerPos={providerPos} userPos={userPos} />

          <Marker
            position={providerPos}
            icon={createPulsingProviderIcon(provider.verification_status === "VERIFIED")}
          >
            <Popup>
              <div className="text-xs space-y-1">
                <p className="font-bold text-charcoal">{provider.business_name}</p>
                <p className="text-gray-600">{provider.address}</p>
              </div>
            </Popup>
          </Marker>

          {userPos && (
            <>
              <Marker position={userPos} icon={createLiveUserIcon()}>
                <Popup>
                  <div className="text-xs font-semibold text-charcoal">Your Live Location</div>
                </Popup>
              </Marker>
              <Polyline
                positions={[userPos, providerPos]}
                pathOptions={{
                  color: "#F5C542",
                  weight: 4,
                  opacity: 0.95,
                  dashArray: "8 6",
                  className: "yd-animated-route",
                }}
              />
            </>
          )}
          </MapContainer>
        </div>

        {/* Floating Bottom-Left Details Card */}
        <div className="absolute bottom-4 left-4 right-4 sm:right-auto sm:w-96 z-[500] bg-white/95 dark:bg-[#1c1d21]/95 backdrop-blur-md rounded-2xl border border-gray-200 dark:border-white/15 shadow-2xl p-4 space-y-3">
          {/* Distance & ETA Banner */}
          {distanceKm !== null && etaText ? (
            <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-primary/15 border border-primary/40">
              <div className="flex items-center gap-2">
                <Navigation className="w-4 h-4 text-charcoal dark:text-primary shrink-0" />
                <div>
                  <span className="text-[11px] text-muted dark:text-gray-400 block">
                    Distance
                  </span>
                  <span className="text-sm font-extrabold text-charcoal dark:text-white">
                    {distanceKm} km
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-charcoal dark:text-primary shrink-0" />
                <div>
                  <span className="text-[11px] text-muted dark:text-gray-400 block">
                    Est. Arrival (ETA)
                  </span>
                  <span className="text-sm font-extrabold text-charcoal dark:text-white">
                    {etaText}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-2.5 rounded-xl bg-cream dark:bg-white/5 border border-gray-200 dark:border-white/10 text-xs text-muted dark:text-gray-300 flex items-center justify-between gap-2">
              <span>Enable GPS to see distance & ETA from you.</span>
              <button
                type="button"
                onClick={handleGetLiveLocation}
                className="font-semibold text-charcoal dark:text-primary hover:underline shrink-0"
              >
                Locate me
              </button>
            </div>
          )}

          {/* Basic Provider Details */}
          <div className="flex items-center justify-between gap-2">
            <StarRating rating={provider.avg_rating} count={provider.review_count} />
            <AvailabilityBadge status={provider.availability} />
          </div>

          <div className="text-xs text-gray-700 dark:text-gray-300 space-y-1.5">
            <p className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
              <span>
                {provider.address}, {provider.locality}, {provider.city} - {provider.pincode}
              </span>
            </p>
            <div className="flex items-center justify-between pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-primary" />
                {provider.working_hours}
              </span>
              <span className="font-bold text-charcoal dark:text-white">
                Visit: {formatINR(provider.visiting_charge)}
              </span>
            </div>
          </div>

          {/* Direct Contact Actions */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <a href={`tel:+91${provider.phone}`}>
              <Button variant="primary" size="sm" className="w-full">
                <Phone className="w-3.5 h-3.5" />
                Call Now
              </Button>
            </a>
            <a
              href={formatWhatsAppUrl(provider.phone, provider.business_name)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="success" size="sm" className="w-full">
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </Button>
            </a>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
