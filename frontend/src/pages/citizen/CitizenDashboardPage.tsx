import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Mail, MessageSquare, Phone, Search, Star, User as UserIcon } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { reviewsApi } from "../../services/endpoints";
import { formatDate } from "../../utils/cn";
import { Button, Card, Skeleton, StarRating } from "../../components/common/UI";

export function CitizenDashboardPage() {
  const { user } = useAuth();
  const { data: myReviews, isLoading } = useQuery({
    queryKey: ["my-reviews"],
    queryFn: reviewsApi.myReviews,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal dark:text-white">
            Welcome, {user?.full_name}
          </h1>
          <p className="text-sm text-muted dark:text-gray-400 mt-0.5">
            Manage your account and track reviews you have shared with local providers.
          </p>
        </div>
        <Link to="/explore">
          <Button variant="primary">
            <Search className="w-4 h-4" />
            Explore Services
          </Button>
        </Link>
      </div>

      {/* Account Info & Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5 md:col-span-2 space-y-3">
          <h2 className="text-base font-bold text-charcoal dark:text-white flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-primary" />
            Account Information
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-lg bg-cream dark:bg-white/5">
              <span className="text-xs text-muted dark:text-gray-400 block">Full Name</span>
              <span className="font-semibold text-charcoal dark:text-white">{user?.full_name}</span>
            </div>
            <div className="p-3 rounded-lg bg-cream dark:bg-white/5">
              <span className="text-xs text-muted dark:text-gray-400 block">Role</span>
              <span className="font-semibold text-charcoal dark:text-white">{user?.role}</span>
            </div>
            <div className="p-3 rounded-lg bg-cream dark:bg-white/5 flex items-center gap-2">
              <Mail className="w-4 h-4 text-muted shrink-0" />
              <span className="truncate font-medium text-charcoal dark:text-gray-200">{user?.email}</span>
            </div>
            <div className="p-3 rounded-lg bg-cream dark:bg-white/5 flex items-center gap-2">
              <Phone className="w-4 h-4 text-muted shrink-0" />
              <span className="font-medium text-charcoal dark:text-gray-200">{user?.phone}</span>
            </div>
          </div>
        </Card>

        <Card className="p-5 flex flex-col justify-between bg-charcoal text-white">
          <div>
            <div className="w-10 h-10 rounded-lg bg-primary/20 text-primary flex items-center justify-center mb-3">
              <MessageSquare className="w-5 h-5" />
            </div>
            <p className="text-xs text-gray-400 uppercase tracking-wider">Reviews Submitted</p>
            <p className="text-3xl font-extrabold mt-1">
              {isLoading ? "—" : myReviews?.length ?? 0}
            </p>
          </div>
          <Link
            to="/my-reviews"
            className="text-xs font-semibold text-primary hover:underline mt-4 inline-block"
          >
            View all my reviews →
          </Link>
        </Card>
      </div>

      {/* Recent Reviews */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-charcoal dark:text-white">Recent Reviews</h2>
          <Link to="/my-reviews" className="text-xs font-semibold text-charcoal dark:text-primary hover:underline">
            Manage all
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        ) : !myReviews || myReviews.length === 0 ? (
          <div className="text-center py-8 text-sm text-muted">
            <Star className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            You haven't reviewed any service provider yet.
          </div>
        ) : (
          <div className="space-y-3">
            {myReviews.slice(0, 3).map((rev) => (
              <div
                key={rev.id}
                className="p-4 rounded-xl border border-gray-100 dark:border-white/10 bg-gray-50/50 dark:bg-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <Link
                    to={`/providers/${rev.provider_id}`}
                    className="font-bold text-sm text-charcoal dark:text-white hover:underline"
                  >
                    {rev.provider_name}
                  </Link>
                  <p className="text-xs text-muted dark:text-gray-400">
                    {rev.category_name} • {rev.provider_city} • {formatDate(rev.created_at)}
                  </p>
                  <p className="text-sm text-gray-700 dark:text-gray-300 mt-1.5">{rev.comment}</p>
                </div>
                <StarRating rating={rev.rating} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
