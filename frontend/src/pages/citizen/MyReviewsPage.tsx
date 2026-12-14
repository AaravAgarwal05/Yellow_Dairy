import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Edit2, MessageSquare, Star } from "lucide-react";
import { reviewsApi } from "../../services/endpoints";
import { getApiErrorMessage } from "../../services/api";
import { formatDate } from "../../utils/cn";
import {
  Button,
  Card,
  EmptyState,
  Skeleton,
  StarRating,
  Textarea,
} from "../../components/common/UI";

export function MyReviewsPage() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");

  const { data: reviews, isLoading } = useQuery({
    queryKey: ["my-reviews"],
    queryFn: reviewsApi.myReviews,
  });

  const updateMutation = useMutation({
    mutationFn: ({
      reviewId,
      payload,
    }: {
      reviewId: number;
      payload: { rating: number; comment: string };
    }) => reviewsApi.update(reviewId, payload),
    onSuccess: () => {
      toast.success("Review updated successfully.");
      setEditingId(null);
      queryClient.invalidateQueries({ queryKey: ["my-reviews"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to update review.")),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal dark:text-white">My Reviews</h1>
        <p className="text-sm text-muted dark:text-gray-400 mt-0.5">
          View and edit reviews you have submitted for service providers.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : !reviews || reviews.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No reviews yet"
          description="Explore local service providers and share your feedback after availing a service."
          action={
            <Link to="/explore">
              <Button variant="primary">Explore Providers</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => {
            const isEditing = editingId === rev.id;
            return (
              <Card key={rev.id} className="p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <Link
                      to={`/providers/${rev.provider_id}`}
                      className="text-base font-bold text-charcoal dark:text-white hover:underline"
                    >
                      {rev.provider_name}
                    </Link>
                    <p className="text-xs text-muted dark:text-gray-400">
                      {rev.category_name} • {rev.provider_city} • {formatDate(rev.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StarRating rating={rev.rating} />
                    {!isEditing && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditingId(rev.id);
                          setEditRating(rev.rating);
                          setEditComment(rev.comment);
                        }}
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        Edit
                      </Button>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-3 pt-2 border-t border-gray-100">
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
                      rows={3}
                      maxLength={500}
                      value={editComment}
                      onChange={(e) => setEditComment(e.target.value)}
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            reviewId: rev.id,
                            payload: { rating: editRating, comment: editComment.trim() },
                          })
                        }
                      >
                        Save Changes
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{rev.comment}</p>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
