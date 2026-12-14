import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Clock,
  MessageSquare,
  ShieldCheck,
  Star,
  Users,
  Wrench,
} from "lucide-react";
import { adminApi } from "../../services/endpoints";
import { Card, Skeleton } from "../../components/common/UI";

const PIE_COLORS = ["#21865B", "#F5C542", "#DC4545", "#6B7280"];

export function AdminDashboardPage() {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: adminApi.getStats,
  });

  if (isLoading || !stats) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  const kpis = [
    {
      label: "Total Providers",
      value: stats.total_providers,
      icon: Wrench,
      color: "bg-primary/20 text-charcoal",
      to: "/admin/providers",
    },
    {
      label: "Verified Providers",
      value: stats.total_verified_providers,
      icon: ShieldCheck,
      color: "bg-emerald-100 text-success",
      to: "/admin/providers",
    },
    {
      label: "Pending Verifications",
      value: stats.pending_verifications,
      icon: Clock,
      color: "bg-amber-100 text-amber-700",
      to: "/admin/verifications",
    },
    {
      label: "Total Citizens",
      value: stats.total_citizens,
      icon: Users,
      color: "bg-blue-100 text-blue-700",
      to: "/admin",
    },
    {
      label: "Total Reviews",
      value: stats.total_reviews,
      icon: MessageSquare,
      color: "bg-purple-100 text-purple-700",
      to: "/admin/reviews",
    },
    {
      label: "Avg Platform Rating",
      value: stats.avg_platform_rating.toFixed(2),
      icon: Star,
      color: "bg-primary/20 text-charcoal",
      to: "/admin/reviews",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal">Admin Analytics Dashboard</h1>
        <p className="text-sm text-muted mt-0.5">
          Real-time platform metrics across Madhya Pradesh.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} to={kpi.to}>
              <Card className="p-5 hover:border-primary transition-colors flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-muted">{kpi.label}</p>
                  <p className="text-2xl font-extrabold text-charcoal mt-1">
                    {kpi.value}
                  </p>
                </div>
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center ${kpi.color}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6">
          <h2 className="text-base font-bold text-charcoal mb-4">
            Providers by Category
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.providers_by_category}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10 }}
                  interval={0}
                  angle={-25}
                  textAnchor="end"
                  height={60}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#F5C542" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-bold text-charcoal mb-4">
            Providers by City
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.providers_by_city}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#202124" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-bold text-charcoal mb-4">
            Verification Status Distribution
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.verification_distribution}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {stats.verification_distribution.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-bold text-charcoal mb-4">
            Rating Distribution
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.rating_distribution} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={60} />
                <Tooltip />
                <Bar dataKey="count" fill="#21865B" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
