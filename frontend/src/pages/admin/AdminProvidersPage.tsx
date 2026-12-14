import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ExternalLink, Search, Users } from "lucide-react";
import { adminApi } from "../../services/endpoints";
import { getApiErrorMessage } from "../../services/api";
import type { Provider, VerificationStatus } from "../../types";
import { MP_CITIES } from "../../utils/constants";
import { formatINR } from "../../utils/cn";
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

export function AdminProvidersPage() {
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [confirmAction, setConfirmAction] = useState<{
    provider: Provider;
    verification_status?: VerificationStatus;
    is_active?: boolean;
    label: string;
  } | null>(null);

  const { data: providers, isLoading } = useQuery({
    queryKey: ["admin-providers", q, city, statusFilter],
    queryFn: () =>
      adminApi.listProviders({
        q: q.trim() || undefined,
        city: city || undefined,
        verification_status: (statusFilter as VerificationStatus) || undefined,
      }),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      providerId,
      payload,
    }: {
      providerId: number;
      payload: { verification_status?: VerificationStatus; is_active?: boolean };
    }) => adminApi.updateProviderStatus(providerId, payload),
    onSuccess: () => {
      toast.success("Provider status updated.");
      setConfirmAction(null);
      queryClient.invalidateQueries({ queryKey: ["admin-providers"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      queryClient.invalidateQueries({ queryKey: ["providers"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to update provider.")),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal dark:text-white">Manage Providers</h1>
        <p className="text-sm text-muted dark:text-gray-400 mt-0.5">
          Search, inspect, verify, or activate/deactivate service providers.
        </p>
      </div>

      <Card className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search business, city, locality..."
            className="pl-9"
          />
        </div>
        <Select value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="">All Cities</option>
          {MP_CITIES.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Verification Statuses</option>
          <option value="VERIFIED">Verified</option>
          <option value="PENDING_VERIFICATION">Pending</option>
          <option value="UNVERIFIED">Unverified</option>
          <option value="REJECTED">Rejected</option>
        </Select>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : !providers || providers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No providers found"
          description="Try adjusting your search or filter criteria."
        />
      ) : (
        <div className="space-y-3">
          {providers.map((p) => (
            <Card key={p.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-charcoal dark:text-white text-base">{p.business_name}</h3>
                  {p.provider_code && (
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-gray-100 dark:bg-white/10 text-charcoal dark:text-primary">
                      {p.provider_code}
                    </span>
                  )}
                  <VerificationBadge status={p.verification_status} />
                  {!p.is_active && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-danger">
                      Inactive
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted dark:text-gray-400">
                  {p.category?.name} • {p.locality}, {p.city} • {formatINR(p.visiting_charge)} • ★{" "}
                  {p.avg_rating.toFixed(1)} ({p.review_count})
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link to={`/providers/${p.provider_code || p.id}`}>
                  <Button variant="outline" size="sm">
                    <ExternalLink className="w-3.5 h-3.5" />
                    View
                  </Button>
                </Link>

                {p.verification_status !== "VERIFIED" && (
                  <Button
                    variant="success"
                    size="sm"
                    onClick={() =>
                      setConfirmAction({
                        provider: p,
                        verification_status: "VERIFIED",
                        label: `Mark "${p.business_name}" as Verified?`,
                      })
                    }
                  >
                    Verify
                  </Button>
                )}

                <Button
                  variant={p.is_active ? "danger" : "primary"}
                  size="sm"
                  onClick={() =>
                    setConfirmAction({
                      provider: p,
                      is_active: !p.is_active,
                      label: p.is_active
                        ? `Deactivate "${p.business_name}"? They will be hidden from public search.`
                        : `Reactivate "${p.business_name}"?`,
                    })
                  }
                >
                  {p.is_active ? "Deactivate" : "Activate"}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title="Confirm Provider Action"
        description={confirmAction?.label || ""}
        confirmLabel="Confirm"
        variant={confirmAction?.is_active === false ? "danger" : "primary"}
        isLoading={updateMutation.isPending}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          if (!confirmAction) return;
          updateMutation.mutate({
            providerId: confirmAction.provider.id,
            payload: {
              verification_status: confirmAction.verification_status,
              is_active: confirmAction.is_active,
            },
          });
        }}
      />
    </div>
  );
}
