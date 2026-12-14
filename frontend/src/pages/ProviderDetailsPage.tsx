import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  Briefcase,
  Clock,
  Edit2,
  MapPin,
  MessageCircle,
  Phone,
  Star,
} from "lucide-react";
import { providersApi, reviewsApi } from "../services/endpoints";
import { getApiErrorMessage } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { formatDate, formatINR, formatWhatsAppUrl, getInitials } from "../utils/cn";
import {
  AvailabilityBadge,
  Button,
  Card,
  CategoryIcon,
  EmptyState,
  Skeleton,
  StarRating,
  Textarea,
  VerificationBadge,
} from "../components/common/UI";
import { ProviderMap } from "../components/maps/ProviderMap";

export function ProviderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const providerId = Number(id);
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");

  const {
    data: provider,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["provider", providerId],
    queryFn: () => providersApi.getById(providerId),
    enabled: Number.isFinite(providerId),
  });

  const { data: reviews, isLoading: loadingReviews } = useQuery({
    queryKey: ["provider-reviews", providerId],
    queryFn: () => reviewsApi.listForProvider(providerId),
    enabled: Number.isFinite(providerId),
  });

  const createReviewMutation = useMutation({
    mutationFn: (payload: { rating: number; comment: string }) =>
      reviewsApi.create(providerId, payload),
    onSuccess: () => {
      toast.success("Thank you! Your review has been published.");
      setComment("");
      setRating(5);
      queryClient.invalidateQueries({ queryKey: ["provider", providerId] });
      queryClient.invalidateQueries({ queryKey: ["provider-reviews", providerId] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not submit review."));
    },
  });

  const updateReviewMutation = useMutation({
    mutationFn: ({
      reviewId,
      payload,
    }: {
      reviewId: number;
      payload: { rating: number; comment: string };
    }) => reviewsApi.update(reviewId, payload),
    onSuccess: () => {
      toast.success("Your review has been updated.");
      setEditingReviewId(null);
      queryClient.invalidateQueries({ queryKey: ["provider", providerId] });
      queryClient.invalidateQueries({ queryKey: ["provider-reviews", providerId] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not update review."));
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <Skeleton className="h-48" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (isError || !provider) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <EmptyState
          title="Provider not found"
          description="This service provider listing may have been removed or deactivated."
          action={
            <Link to="/explore">
              <Button variant="primary">Back to Explore</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const myExistingReview = reviews?.find((r) => r.citizen_id === user?.id);
  const canWriteReview =
    user?.role === "CITIZEN" && !myExistingReview && provider.user_id !== user.id;

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 3) {
      toast.error("Please write at least 3 characters for your review.");
      return;
    }
    createReviewMutation.mutate({ rating, comment: comment.trim() });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-charcoal"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Explore Services
      </Link>

      {/* Main Profile Header Card */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="flex items-start gap-4">
            {provider.profile_image_url ? (
              <img
                src={provider.profile_image_url}
                alt={provider.business_name}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-gray-200 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-charcoal text-primary font-extrabold text-xl flex items-center justify-center shrink-0">
                {getInitials(provider.business_name)}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal">
                  {provider.business_name}
                </h1>
                <VerificationBadge status={provider.verification_status} />
              </div>

              <div className="flex flex-wrap items-center gap-3 text-sm text-muted mt-2">
                <span className="inline-flex items-center gap-1.5 font-medium text-charcoal">
                  <CategoryIcon name={provider.category?.icon_name} className="w-4 h-4" />
                  {provider.category?.name}
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="w-4 h-4" />
                  {provider.experience_years} years experience
                </span>
                <span>•</span>
                <AvailabilityBadge status={provider.availability} />
              </div>

              <div className="mt-3">
                <StarRating
                  rating={provider.avg_rating}
                  count={provider.review_count}
                  size="md"
                />
              </div>
            </div>
          </div>

          {/* Contact & Charge Box */}
          <div className="bg-cream rounded-xl p-4 border border-gray-200 min-w-[240px] space-y-3">
            <div>
              <span className="text-xs text-muted uppercase tracking-wider font-semibold">
                Visiting Charge
              </span>
              <p className="text-2xl font-extrabold text-charcoal">
                {formatINR(provider.visiting_charge)}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <a href={`tel:+91${provider.phone}`} className="w-full">
                <Button variant="primary" className="w-full">
                  <Phone className="w-4 h-4" />
                  Call {provider.phone}
                </Button>
              </a>
              <a
                href={formatWhatsAppUrl(provider.phone, provider.business_name)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full"
              >
                <Button variant="success" className="w-full">
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp Provider
                </Button>
              </a>
            </div>
          </div>
        </div>

        {/* About & Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 pt-6 border-t border-gray-100">
          <div className="md:col-span-2 space-y-3">
            <h2 className="text-lg font-bold text-charcoal">About Service</h2>
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
              {provider.description}
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <h2 className="text-lg font-bold text-charcoal">Location & Hours</h2>
            <div className="flex items-start gap-2.5 text-gray-700">
              <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-charcoal">{provider.address}</p>
                <p className="text-xs text-muted">
                  {provider.locality}, {provider.city}, {provider.district} - {provider.pincode}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 text-gray-700">
              <Clock className="w-4 h-4 text-primary shrink-0" />
              <span>{provider.working_hours}</span>
            </div>
          </div>
        </div>
      </Card>

      {/* Map + Reviews Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Map */}
        <div className="lg:col-span-5">
          <Card className="p-4">
            <h2 className="text-base font-bold text-charcoal mb-3">Service Location Map</h2>
            <ProviderMap
              providers={[provider]}
              center={[provider.latitude, provider.longitude]}
              zoom={13}
              heightClass="h-[320px]"
            />
          </Card>
        </div>

        {/* Reviews */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-charcoal">
                Customer Reviews ({provider.review_count})
              </h2>
              <StarRating rating={provider.avg_rating} />
            </div>

            {/* Write Review Form for Citizens */}
            {canWriteReview && (
              <form
                onSubmit={handleSubmitReview}
                className="mb-6 p-4 rounded-xl bg-cream border border-gray-200 space-y-3"
              >
                <h3 className="text-sm font-bold text-charcoal">Write a Review</h3>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-0.5 focus:outline-none"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`w-6 h-6 transition ${
                          star <= rating
                            ? "fill-primary text-primary"
                            : "fill-gray-200 text-gray-300"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-semibold text-charcoal ml-2">
                    {rating} / 5
                  </span>
                </div>
                <Textarea
                  rows={3}
                  maxLength={500}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share your experience with this service provider (max 500 characters)..."
                />
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted">{comment.length}/500</span>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={createReviewMutation.isPending}
                  >
                    {createReviewMutation.isPending ? "Submitting..." : "Submit Review"}
                  </Button>
                </div>
              </form>
            )}

            {!user && (
              <div className="mb-5 p-3.5 rounded-lg bg-primary/10 border border-primary/30 flex items-center justify-between gap-3">
                <p className="text-xs text-charcoal font-medium">
                  Want to rate this service provider? Sign in with a Citizen account.
                </p>
                <Link to="/login">
                  <Button variant="secondary" size="sm">
                    Login
                  </Button>
                </Link>
              </div>
            )}

            {/* Reviews List */}
            {loadingReviews ? (
              <div className="space-y-3">
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
              </div>
            ) : !reviews || reviews.length === 0 ? (
              <p className="text-sm text-muted py-6 text-center">
                No reviews yet. Be the first citizen to share feedback!
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => {
                  const isOwner = user?.id === rev.citizen_id;
                  const isEditing = editingReviewId === rev.id;

                  return (
                    <div
                      key={rev.id}
                      className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-bold text-charcoal">
                            {rev.citizen_name}
                          </span>
                          <span className="text-xs text-muted ml-2">
                            {formatDate(rev.created_at)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <StarRating rating={rev.rating} />
                          {isOwner && !isEditing && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingReviewId(rev.id);
                                setEditRating(rev.rating);
                                setEditComment(rev.comment);
                              }}
                              className="text-xs text-muted hover:text-charcoal inline-flex items-center gap-1 ml-1"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              Edit
                            </button>
                          )}
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="space-y-2 pt-2">
                          <div className="flex items-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setEditRating(star)}
                              >
                                <Star
                                  className={`w-5 h-5 ${
                                    star <= editRating
                                      ? "fill-primary text-primary"
                                      : "fill-gray-200 text-gray-300"
                                  }`}
                                />
                              </button>
                            ))}
                          </div>
                          <Textarea
                            rows={2}
                            maxLength={500}
                            value={editComment}
                            onChange={(e) => setEditComment(e.target.value)}
                          />
                          <div className="flex items-center gap-2 justify-end">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setEditingReviewId(null)}
                            >
                              Cancel
                            </Button>
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              disabled={updateReviewMutation.isPending}
                              onClick={() =>
                                updateReviewMutation.mutate({
                                  reviewId: rev.id,
                                  payload: {
                                    rating: editRating,
                                    comment: editComment.trim(),
                                  },
                                })
                              }
                            >
                              Save Changes
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-700 leading-relaxed">
                          {rev.comment}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
