import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, ShieldCheck, XCircle } from "lucide-react";
import { adminApi } from "../../services/endpoints";
import { getApiErrorMessage } from "../../services/api";
import type { VerificationRequest, VerificationStatus } from "../../types";
import { formatDate } from "../../utils/cn";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Select,
  Skeleton,
  VerificationBadge,
} from "../../components/common/UI";

export function AdminVerificationsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("PENDING_VERIFICATION");
  const [remarksMap, setRemarksMap] = useState<Record<number, string>>({});
  const [confirmTarget, setConfirmTarget] = useState<{
    req: VerificationRequest;
    decision: "VERIFIED" | "REJECTED";
  } | null>(null);

  const { data: requests, isLoading } = useQuery({
    queryKey: ["admin-verifications", statusFilter],
    queryFn: () =>
      adminApi.listVerifications(
        statusFilter ? (statusFilter as VerificationStatus) : undefined
      ),
  });

  const decideMutation = useMutation({
    mutationFn: ({
      id,
      status,
      remarks,
    }: {
      id: number;
      status: "VERIFIED" | "REJECTED";
      remarks?: string;
    }) => adminApi.decideVerification(id, { status, admin_remarks: remarks }),
    onSuccess: (_, vars) => {
      toast.success(
        vars.status === "VERIFIED"
          ? "Provider verified successfully!"
          : "Verification request rejected."
      );
      setConfirmTarget(null);
      queryClient.invalidateQueries({ queryKey: ["admin-verifications"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      queryClient.invalidateQueries({ queryKey: ["admin-providers"] });
      queryClient.invalidateQueries({ queryKey: ["providers"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to update verification.")),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal">
            Verification Requests
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Review and approve or reject provider verification requests.
          </p>
        </div>
        <div className="w-52">
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter verification status"
          >
            <option value="PENDING_VERIFICATION">Pending Review</option>
            <option value="VERIFIED">Verified</option>
            <option value="REJECTED">Rejected</option>
            <option value="">All Requests</option>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : !requests || requests.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No verification requests"
          description="There are no verification requests matching the selected status filter."
        />
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <Card key={req.id} className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h3 className="text-base font-bold text-charcoal">
                      {req.provider_name}
                    </h3>
                    <VerificationBadge status={req.status} />
                  </div>
                  <p className="text-xs text-muted mt-1">
                    {req.category_name} • {req.city} • Submitted{" "}
                    {formatDate(req.submitted_at)}
                  </p>
                </div>
                {req.reference_number && (
                  <span className="text-xs font-mono bg-cream px-2.5 py-1 rounded border border-gray-200 text-charcoal">
                    Ref: {req.reference_number}
                  </span>
                )}
              </div>

              <div className="p-3 rounded-lg bg-cream text-sm text-gray-700 space-y-1">
                <p>{req.description}</p>
                {req.additional_info && (
                  <p className="text-xs text-muted">Note: {req.additional_info}</p>
                )}
                {req.admin_remarks && (
                  <p className="text-xs font-medium text-charcoal pt-1">
                    Admin Remarks: {req.admin_remarks}
                  </p>
                )}
              </div>

              {req.status === "PENDING_VERIFICATION" && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2 border-t border-gray-100">
                  <Input
                    placeholder="Optional admin remarks..."
                    value={remarksMap[req.id] || ""}
                    onChange={(e) =>
                      setRemarksMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    className="flex-1"
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      variant="success"
                      size="sm"
                      onClick={() =>
                        setConfirmTarget({ req, decision: "VERIFIED" })
                      }
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Approve
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() =>
                        setConfirmTarget({ req, decision: "REJECTED" })
                      }
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={
          confirmTarget?.decision === "VERIFIED"
            ? "Approve Provider Verification?"
            : "Reject Verification Request?"
        }
        description={
          confirmTarget?.decision === "VERIFIED"
            ? `This will grant the Verified badge to "${confirmTarget?.req.provider_name}" across all listings and maps.`
            : `This will mark "${confirmTarget?.req.provider_name}" as Rejected. They can submit a new request later.`
        }
        confirmLabel={
          confirmTarget?.decision === "VERIFIED" ? "Yes, Approve" : "Yes, Reject"
        }
        variant={confirmTarget?.decision === "VERIFIED" ? "success" : "danger"}
        isLoading={decideMutation.isPending}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={() => {
          if (!confirmTarget) return;
          decideMutation.mutate({
            id: confirmTarget.req.id,
            status: confirmTarget.decision,
            remarks: remarksMap[confirmTarget.req.id]?.trim() || undefined,
          });
        }}
      />
    </div>
  );
}
