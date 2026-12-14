import { useQuery } from "@tanstack/react-query";
import { History } from "lucide-react";
import { adminApi } from "../../services/endpoints";
import { formatDate } from "../../utils/cn";
import { Card, EmptyState, Skeleton } from "../../components/common/UI";

export function AdminAuditLogsPage() {
  const { data: logs, isLoading } = useQuery({
    queryKey: ["admin-audit-logs"],
    queryFn: () => adminApi.listAuditLogs(100),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal dark:text-white">Audit Logs</h1>
        <p className="text-sm text-muted dark:text-gray-400 mt-0.5">
          Immutable log of verification decisions, status updates, and moderation actions.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : !logs || logs.length === 0 ? (
        <EmptyState
          icon={History}
          title="No audit logs yet"
          description="Admin actions such as verification approvals or review removals will appear here."
        />
      ) : (
        <div className="space-y-2.5">
          {logs.map((log) => (
            <Card key={log.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-primary/20 text-charcoal dark:text-primary text-xs font-bold">
                    {log.action}
                  </span>
                  <span className="text-xs text-muted dark:text-gray-400">
                    {log.target_entity} #{log.target_id ?? "—"}
                  </span>
                </div>
                {log.details && (
                  <p className="text-xs text-gray-700 dark:text-gray-300 mt-1">{log.details}</p>
                )}
              </div>
              <span className="text-xs text-muted dark:text-gray-400 shrink-0">
                {formatDate(log.created_at)} • Actor #{log.actor_id ?? "System"}
              </span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
