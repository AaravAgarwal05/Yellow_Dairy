import { Link } from "react-router-dom";
import { Briefcase, MapPin, Navigation } from "lucide-react";
import type { Provider } from "../../types";
import { formatINR, getInitials } from "../../utils/cn";
import {
  AvailabilityBadge,
  Button,
  Card,
  CategoryIcon,
  StarRating,
  VerificationBadge,
} from "../common/UI";

export function ProviderCard({ provider }: { provider: Provider }) {
  return (
    <Card className="p-5 flex flex-col justify-between hover:shadow-md hover:border-primary/60 transition-all">
      <div>
        {/* Top Row: Avatar + Name + Badges */}
        <div className="flex items-start gap-3.5">
          {provider.profile_image_url ? (
            <img
              src={provider.profile_image_url}
              alt={provider.business_name}
              className="w-12 h-12 rounded-xl object-cover border border-gray-200 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-charcoal text-primary font-bold text-base flex items-center justify-center shrink-0">
              {getInitials(provider.business_name)}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="font-bold text-charcoal text-base truncate">
                {provider.business_name}
              </h3>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted mt-0.5">
              <CategoryIcon
                name={provider.category?.icon_name}
                className="w-3.5 h-3.5 text-charcoal"
              />
              <span className="font-medium text-charcoal/80">
                {provider.category?.name ?? "Service"}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Briefcase className="w-3 h-3" />
                {provider.experience_years} yrs exp
              </span>
            </div>
          </div>
        </div>

        {/* Badges */}
        <div className="flex items-center flex-wrap gap-2 mt-3.5">
          <VerificationBadge status={provider.verification_status} />
          <AvailabilityBadge status={provider.availability} />
        </div>

        {/* Location */}
        <div className="flex items-center justify-between gap-2 mt-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-charcoal/70 shrink-0" />
            <span className="truncate">
              {provider.locality}, {provider.city}
            </span>
          </span>
          {provider.distance_km !== undefined && provider.distance_km !== null && (
            <span className="inline-flex items-center gap-1 font-semibold text-charcoal shrink-0">
              <Navigation className="w-3 h-3 text-primary" />
              {provider.distance_km} km
            </span>
          )}
        </div>

        {/* Description preview */}
        <p className="text-xs text-gray-600 mt-2.5 line-clamp-2 leading-relaxed">
          {provider.description}
        </p>
      </div>

      {/* Footer: Rating + Charge + CTA */}
      <div className="mt-4 pt-3.5 border-t border-gray-100 flex items-center justify-between gap-3">
        <div>
          <StarRating rating={provider.avg_rating} count={provider.review_count} />
          <p className="text-xs text-muted mt-1">
            Visiting charge:{" "}
            <span className="font-bold text-charcoal">
              {formatINR(provider.visiting_charge)}
            </span>
          </p>
        </div>
        <Link to={`/providers/${provider.id}`}>
          <Button variant="secondary" size="sm">
            View Profile
          </Button>
        </Link>
      </div>
    </Card>
  );
}
