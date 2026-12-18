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
    <Card className="p-5 h-full flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-lg hover:border-primary/70 transition-all duration-200">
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
              <h3 className="font-bold text-charcoal dark:text-gray-100 text-base truncate">
                {provider.business_name}
              </h3>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted dark:text-gray-400 mt-0.5">
              <CategoryIcon
                name={provider.category?.icon_name}
                className="w-3.5 h-3.5 text-charcoal dark:text-primary"
              />
              <span className="font-medium text-charcoal/80 dark:text-gray-200">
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
          {provider.provider_code && (
            <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-gray-100 dark:bg-white/10 text-charcoal dark:text-primary border border-gray-200 dark:border-white/15">
              {provider.provider_code}
            </span>
          )}
          <VerificationBadge status={provider.verification_status} />
          <AvailabilityBadge status={provider.availability} />
        </div>

        {/* Location */}
        <div className="flex items-center justify-between gap-2 mt-3 text-xs text-muted dark:text-gray-400">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="w-3.5 h-3.5 text-charcoal/70 dark:text-gray-400 shrink-0" />
            <span className="truncate">
              {provider.locality}, {provider.city}
            </span>
          </span>
          {provider.distance_km !== undefined && provider.distance_km !== null && (
            <span className="inline-flex items-center gap-1 font-semibold text-charcoal dark:text-primary shrink-0">
              <Navigation className="w-3 h-3 text-primary" />
              {provider.distance_km} km
            </span>
          )}
        </div>

        {/* Description preview */}
        <p className="text-xs text-gray-600 dark:text-gray-300 mt-2.5 line-clamp-2 leading-relaxed">
          {provider.description}
        </p>
      </div>

      {/* Footer: Rating + Charge + CTA */}
      <div className="mt-4 pt-3.5 border-t border-gray-100 dark:border-white/10 flex items-center justify-between gap-3">
        <div>
          <StarRating rating={provider.avg_rating} count={provider.review_count} />
          <p className="text-xs text-muted dark:text-gray-400 mt-1">
            Visiting charge:{" "}
            <span className="font-bold text-charcoal dark:text-gray-100">
              {formatINR(provider.visiting_charge)}
            </span>
          </p>
        </div>
        <Link to={`/providers/${provider.provider_code || provider.id}`}>
          <Button variant="secondary" size="sm">
            View Profile
          </Button>
        </Link>
      </div>
    </Card>
  );
}
