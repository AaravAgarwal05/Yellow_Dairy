import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Clock,
  Edit2,
  Flag,
  Lock,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  Sparkles,
  Star,
  ThumbsUp,
} from "lucide-react";
import { motion } from "framer-motion";
import { aiApi, providersApi, reviewsApi } from "../services/endpoints";
import { getApiErrorMessage } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { formatDate, formatINR, formatWhatsAppUrl, getInitials } from "../utils/cn";
import {
  AvailabilityBadge,
  Button,
  Card,
  CategoryIcon,
  EmptyState,
  ProviderDetailsSkeleton,
  Skeleton,
  StarRating,
  Textarea,
  VerificationBadge,
} from "../components/common/UI";
import { MATERIAL_EASE, MotionPage } from "../components/common/Motion";
import { ProviderMap } from "../components/maps/ProviderMap";
import { ImmersiveProviderMapModal } from "../components/maps/ImmersiveProviderMapModal";

export function ProviderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const providerRef = id || "";
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");
  const [mapFullscreen, setMapFullscreen] = useState(false);

  const REVIEW_TAGS = ["Punctual", "Fair Pricing", "Quality Work", "Polite", "Clean Execution"];

  const {
    data: provider,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["provider", providerRef],
    queryFn: () => providersApi.getById(providerRef),
    enabled: Boolean(providerRef),
  });

  const { data: reviews, isLoading: loadingReviews } = useQuery({
    queryKey: ["provider-reviews", providerRef],
    queryFn: () => reviewsApi.listForProvider(providerRef),
    enabled: Boolean(providerRef),
  });

  const { data: reviewInsights, isLoading: loadingInsights } = useQuery({
    queryKey: ["provider-review-insights", provider?.id],
    queryFn: () => aiApi.getReviewInsights(provider!.id),
    enabled: Boolean(provider?.id),
    staleTime: 60_000,
  });

  const createReviewMutation = useMutation({
    mutationFn: (payload: { rating: number; comment: string; tags?: string }) =>
      reviewsApi.create(providerRef, payload),
    onSuccess: () => {
      toast.success("Thank you! Your review has been published.");
      setComment("");
      setSelectedTags([]);
      setRating(5);
      queryClient.invalidateQueries({ queryKey: ["provider", providerRef] });
      queryClient.invalidateQueries({ queryKey: ["provider-reviews", providerRef] });
      queryClient.invalidateQueries({ queryKey: ["provider-review-insights", provider?.id] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not submit review."));
    },
  });

  const flagReviewMutation = useMutation({
    mutationFn: (reviewId: number) => reviewsApi.flag(reviewId),
    onSuccess: () => {
      toast.success("Review flagged for admin moderation.");
      queryClient.invalidateQueries({ queryKey: ["provider-reviews", providerRef] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not flag review.")),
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
      queryClient.invalidateQueries({ queryKey: ["provider", providerRef] });
      queryClient.invalidateQueries({ queryKey: ["provider-reviews", providerRef] });
      queryClient.invalidateQueries({ queryKey: ["provider-review-insights", provider?.id] });
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Could not update review."));
    },
  });

  if (isLoading) {
    return <ProviderDetailsSkeleton />;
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
    createReviewMutation.mutate({
      rating,
      comment: comment.trim(),
      tags: selectedTags.length > 0 ? selectedTags.join(", ") : undefined,
    });
  };

  return (
    <MotionPage className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted dark:text-gray-400 hover:text-charcoal dark:hover:text-white"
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
                <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal dark:text-white">
                  {provider.business_name}
                </h1>
                {provider.provider_code && (
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-mono font-bold bg-gray-100 dark:bg-white/10 text-charcoal dark:text-primary border border-gray-200 dark:border-white/15">
                    {provider.provider_code}
                  </span>
                )}
                <VerificationBadge status={provider.verification_status} />
              </div>

              <div className="flex flex-wrap items-center gap-3 text-sm text-muted dark:text-gray-400 mt-2">
                <span className="inline-flex items-center gap-1.5 font-medium text-charcoal dark:text-gray-200">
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
          <div className="bg-cream dark:bg-white/5 rounded-xl p-4 border border-gray-200 dark:border-white/10 min-w-[240px] space-y-3">
            <div>
              <span className="text-xs text-muted dark:text-gray-400 uppercase tracking-wider font-semibold">
                Visiting Charge
              </span>
              <p className="text-2xl font-extrabold text-charcoal dark:text-white">
                {formatINR(provider.visiting_charge)}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {provider.phone_masked ? (
                <Link to="/login" className="w-full">
                  <Button variant="primary" className="w-full">
                    <Lock className="w-4 h-4" />
                    {provider.phone} (Login to Reveal)
                  </Button>
                </Link>
              ) : (
                <>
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
                </>
              )}
            </div>
          </div>
        </div>

        {/* About & Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8 pt-6 border-t border-gray-100 dark:border-white/10">
          <div className="md:col-span-2 space-y-3">
            <h2 className="text-lg font-bold text-charcoal dark:text-white">About Service</h2>
            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-line">
              {provider.description}
            </p>
          </div>

          <div className="space-y-3 text-sm">
            <h2 className="text-lg font-bold text-charcoal dark:text-white">Location & Hours</h2>
            <div className="flex items-start gap-2.5 text-gray-700 dark:text-gray-300">
              <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-charcoal dark:text-gray-100">{provider.address}</p>
                <p className="text-xs text-muted dark:text-gray-400">
                  {provider.locality}, {provider.city}, {provider.district} - {provider.pincode}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 text-gray-700 dark:text-gray-300">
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
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-charcoal dark:text-white">
                Service Location Map
              </h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setMapFullscreen(true)}
              >
                <Maximize2 className="w-3.5 h-3.5 text-primary" />
                Enlarge Map & ETA
              </Button>
            </div>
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
              <h2 className="text-lg font-bold text-charcoal dark:text-white">
                Customer Reviews ({provider.review_count})
              </h2>
              <StarRating rating={provider.avg_rating} />
            </div>

            {/* AI Review Insights ("What Citizens Say") */}
            {loadingInsights ? (
              <Skeleton className="h-28 w-full mb-5 rounded-xl" />
            ) : reviewInsights && reviewInsights.review_count > 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: MATERIAL_EASE }}
                data-testid="review-insights-card"
                className="mb-5 p-4 rounded-2xl bg-primary/10 dark:bg-primary/5 border border-primary/30 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <h3 className="text-sm font-bold text-charcoal dark:text-white">
                      What Citizens Say
                    </h3>
                  </div>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/10 text-gray-600 dark:text-gray-300">
                    AI Summary ({reviewInsights.review_count} reviews)
                  </span>
                </div>

                <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed">
                  {reviewInsights.summary}
                </p>

                {/* Sentiment Breakdown Bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-medium text-gray-600 dark:text-gray-400">
                    <span className="text-emerald-700 dark:text-emerald-400">
                      {reviewInsights.positive_pct}% Positive
                    </span>
                    {reviewInsights.neutral_pct > 0 && (
                      <span>{reviewInsights.neutral_pct}% Neutral</span>
                    )}
                    {reviewInsights.negative_pct > 0 && (
                      <span className="text-rose-600 dark:text-rose-400">
                        {reviewInsights.negative_pct}% Critical
                      </span>
                    )}
                  </div>
                  <div className="h-2 w-full rounded-full overflow-hidden bg-gray-200 dark:bg-white/10 flex">
                    <div
                      className="bg-emerald-500 h-full"
                      style={{ width: `${reviewInsights.positive_pct}%` }}
                    />
                    <div
                      className="bg-amber-400 h-full"
                      style={{ width: `${reviewInsights.neutral_pct}%` }}
                    />
                    <div
                      className="bg-rose-500 h-full"
                      style={{ width: `${reviewInsights.negative_pct}%` }}
                    />
                  </div>
                </div>

                {(reviewInsights.key_strengths.length > 0 ||
                  reviewInsights.recurring_feedback.length > 0) && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {reviewInsights.key_strengths.map((s) => (
                      <span
                        key={s}
                        className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60"
                      >
                        <ThumbsUp className="w-3 h-3" />
                        {s}
                      </span>
                    ))}
                    {reviewInsights.recurring_feedback.map((f) => (
                      <span
                        key={f}
                        className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60"
                      >
                        <AlertCircle className="w-3 h-3" />
                        {f}
                      </span>
                    ))}
                  </div>
                )}
              </motion.div>
            ) : null}

            {/* Write Review Form for Citizens */}
            {canWriteReview && (
              <form
                onSubmit={handleSubmitReview}
                className="mb-6 p-4 rounded-xl bg-cream dark:bg-white/5 border border-gray-200 dark:border-white/10 space-y-3"
              >
                <h3 className="text-sm font-bold text-charcoal dark:text-white">Write a Review</h3>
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
                  <span className="text-xs font-semibold text-charcoal dark:text-gray-200 ml-2">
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
                <div className="flex flex-wrap gap-1.5">
                  {REVIEW_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setSelectedTags((prev) =>
                            active ? prev.filter((t) => t !== tag) : [...prev, tag]
                          )
                        }
                        className={`px-2.5 py-1 rounded-full text-xs font-medium border transition ${
                          active
                            ? "bg-primary text-charcoal border-primary"
                            : "bg-white dark:bg-[#1c1d21] text-muted dark:text-gray-300 border-gray-200 dark:border-white/15"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted dark:text-gray-400">{comment.length}/500</span>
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
              <div className="mb-5 p-3.5 rounded-lg bg-primary/10 dark:bg-primary/15 border border-primary/30 flex items-center justify-between gap-3">
                <p className="text-xs text-charcoal dark:text-gray-100 font-medium">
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
              <p className="text-sm text-muted dark:text-gray-400 py-6 text-center">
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
                      className="p-4 rounded-xl border border-gray-100 dark:border-white/10 bg-gray-50/50 dark:bg-white/5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-bold text-charcoal dark:text-white">
                            {rev.citizen_name}
                          </span>
                          <span className="text-xs text-muted dark:text-gray-400 ml-2">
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
                              className="text-xs text-muted hover:text-charcoal dark:hover:text-white inline-flex items-center gap-1 ml-1"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              Edit
                            </button>
                          )}
                          {user && !isOwner && !rev.is_flagged && (
                            <button
                              type="button"
                              onClick={() => flagReviewMutation.mutate(rev.id)}
                              title="Flag inappropriate review"
                              className="text-xs text-muted hover:text-danger inline-flex items-center gap-1 ml-1"
                            >
                              <Flag className="w-3.5 h-3.5" />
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
                        <>
                          {rev.tags && (
                            <div className="flex flex-wrap gap-1.5">
                              {rev.tags.split(",").map((t) => (
                                <span
                                  key={t.trim()}
                                  className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-primary/15 text-charcoal dark:text-primary"
                                >
                                  {t.trim()}
                                </span>
                              ))}
                            </div>
                          )}
                          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                            {rev.comment}
                          </p>
                          {rev.provider_reply && (
                            <div className="mt-2 pl-3 border-l-2 border-primary text-xs text-gray-600 dark:text-gray-300 bg-white dark:bg-[#1c1d21] p-2.5 rounded-r-lg">
                              <span className="font-bold text-charcoal dark:text-primary block mb-0.5">
                                Provider Reply:
                              </span>
                              {rev.provider_reply}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>

      <ImmersiveProviderMapModal
        open={mapFullscreen}
        provider={provider}
        onClose={() => setMapFullscreen(false)}
      />
    </MotionPage>
  );
}
