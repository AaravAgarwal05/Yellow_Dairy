import { Link, NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  MessageSquare,
  PlusCircle,
  ShieldCheck,
  Users,
  Edit3,
  ArrowLeft,
  Tags,
  History,
} from "lucide-react";
import { Navbar } from "../components/layout/Navbar";
import { Footer } from "../components/layout/Footer";
import { useAuth } from "../contexts/AuthContext";
import { cn } from "../utils/cn";

export function DashboardLayout() {
  const { user } = useAuth();

  const citizenLinks = [
    { to: "/dashboard", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/my-reviews", label: "My Reviews", icon: MessageSquare, end: false },
  ];

  const providerLinks = [
    { to: "/provider/dashboard", label: "Provider Dashboard", icon: LayoutDashboard, end: true },
    { to: "/provider/create-profile", label: "Create Profile", icon: PlusCircle, end: false },
    { to: "/provider/edit-profile", label: "Edit Profile", icon: Edit3, end: false },
  ];

  const adminLinks = [
    { to: "/admin", label: "Analytics Overview", icon: LayoutDashboard, end: true },
    { to: "/admin/verifications", label: "Verification Requests", icon: ShieldCheck, end: false },
    { to: "/admin/providers", label: "Manage Providers", icon: Users, end: false },
    { to: "/admin/reviews", label: "Manage Reviews", icon: MessageSquare, end: false },
    { to: "/admin/categories", label: "Manage Categories", icon: Tags, end: false },
    { to: "/admin/audit-logs", label: "Audit Logs", icon: History, end: false },
  ];

  const links =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN"
      ? adminLinks
      : user?.role === "PROVIDER"
      ? providerLinks
      : citizenLinks;

  return (
    <div className="min-h-screen flex flex-col bg-cream dark:bg-[#121316]">
      <Navbar />
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          <aside className="lg:w-64 shrink-0">
            <div className="bg-white dark:bg-[#1c1d21] rounded-xl border border-gray-200/80 dark:border-white/10 shadow-sm p-4 sticky top-24">
              <div className="px-3 pb-3 mb-3 border-b border-gray-100 dark:border-white/10">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted dark:text-gray-400">
                  {user?.role} Portal
                </p>
                <p className="text-sm font-bold text-charcoal dark:text-gray-100 truncate mt-0.5">
                  {user?.full_name}
                </p>
              </div>
              <nav className="space-y-1">
                {links.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                          isActive
                            ? "bg-primary/20 text-charcoal dark:text-primary font-semibold"
                            : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 hover:text-charcoal dark:hover:text-white"
                        )
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {item.label}
                    </NavLink>
                  );
                })}
              </nav>
              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-white/10">
                <Link
                  to="/explore"
                  className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-muted dark:text-gray-400 hover:text-charcoal dark:hover:text-white transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Directory
                </Link>
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-1 min-w-0">
            <Outlet />
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
