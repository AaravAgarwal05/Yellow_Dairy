import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { MessageSquare, Search, Trash2 } from "lucide-react";
import { adminApi } from "../../services/endpoints";
import { getApiErrorMessage } from "../../services/api";
import type { ReviewWithProvider } from "../../types";
import { formatDate } from "../../utils/cn";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Skeleton,
  StarRating,
} from "../../components/common/UI";

export function AdminReviewsPage() {
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ReviewWithProvider | null>(null);

  const { data: reviews, isLoading } = useQuery({
    queryKey: ["admin-reviews", q, flaggedOnly],
    queryFn: () =>
      adminApi.listReviews({
        q: q.trim() || undefined,
        flagged_only: flaggedOnly || undefined,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminApi.deleteReview(id),
    onSuccess: () => {
      toast.success("Review removed and provider rating recalculated.");
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      queryClient.invalidateQueries({ queryKey: ["providers"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to delete review.")),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal dark:text-white">Manage Reviews</h1>
        <p className="text-sm text-muted dark:text-gray-400 mt-0.5">
          Monitor citizen feedback and moderate inappropriate reviews.
        </p>
      </div>

      <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex items-center flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search review text..."
            className="pl-9"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-charcoal cursor-pointer">
          <input
            type="checkbox"
            checked={flaggedOnly}
            onChange={(e) => setFlaggedOnly(e.target.checked)}
            className="rounded border-gray-300"
          />
          Flagged Reviews Only
        </label>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : !reviews || reviews.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No reviews found"
          description="No reviews match your current filter."
        />
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <Card key={rev.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-sm text-charcoal dark:text-white">
                    {rev.citizen_name}
                  </span>
                  <span className="text-xs text-muted dark:text-gray-400">reviewed</span>
                  <Link
                    to={`/providers/${rev.provider_id}`}
                    className="font-semibold text-sm text-charcoal dark:text-primary hover:underline"
                  >
                    {rev.provider_name}
                  </Link>
                  <StarRating rating={rev.rating} />
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300">{rev.comment}</p>
                <p className="text-xs text-muted dark:text-gray-400">
                  {rev.category_name} • {rev.provider_city} • {formatDate(rev.created_at)}
                </p>
              </div>

              <Button
                variant="danger"
                size="sm"
                onClick={() => setDeleteTarget(rev)}
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </Button>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Review?"
        description={`Are you sure you want to remove this review by ${deleteTarget?.citizen_name} for ${deleteTarget?.provider_name}? Provider ratings will be recalculated.`}
        confirmLabel="Remove Review"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
      />
    </div>
  );
}
