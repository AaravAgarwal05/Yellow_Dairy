import { useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, LayoutDashboard, LogOut, Menu, Moon, Sun, User as UserIcon, X } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useTheme } from "../../contexts/ThemeContext";
import { Button } from "../common/UI";
import { getInitials } from "../../utils/cn";

export function Navbar() {
  const { user, logout, getDashboardPath } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isMapView =
    location.pathname === "/explore" &&
    new URLSearchParams(location.search).get("view") === "map";
  const isExploreList = location.pathname === "/explore" && !isMapView;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 bg-charcoal text-white border-b border-white/10 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-lg bg-primary text-charcoal flex items-center justify-center font-bold shadow-sm group-hover:scale-105 transition-transform">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-extrabold tracking-tight leading-none">
              Yellow <span className="text-primary">Diary</span>
            </span>
            <span className="text-[10px] text-gray-400 tracking-wide">
              Madhya Pradesh Directory
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              isActive ? "text-primary font-semibold" : "text-gray-200 hover:text-primary transition-colors"
            }
          >
            Home
          </NavLink>
          <Link
            to="/explore"
            className={
              isExploreList
                ? "text-primary font-semibold"
                : "text-gray-200 hover:text-primary transition-colors"
            }
          >
            Explore Services
          </Link>
          <Link
            to="/explore?view=map"
            className={
              isMapView
                ? "text-primary font-semibold"
                : "text-gray-200 hover:text-primary transition-colors"
            }
          >
            Map View
          </Link>
          {(!user || user.role !== "PROVIDER") && (
            <Link
              to="/register?role=PROVIDER"
              className="text-gray-200 hover:text-primary transition-colors"
            >
              Become a Provider
            </Link>
          )}
        </nav>

        {/* Desktop Auth Actions */}
        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="p-2 rounded-lg text-gray-300 hover:text-primary hover:bg-white/10 transition-colors"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          {user ? (
            <>
              <Link
                to={getDashboardPath()}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary-dark hover:bg-white/10 transition text-sm"
              >
                <span className="w-6 h-6 rounded-full bg-primary text-charcoal text-xs font-bold flex items-center justify-center">
                  {getInitials(user.full_name)}
                </span>
                <span className="max-w-[140px] truncate font-medium">{user.full_name}</span>
                <LayoutDashboard className="w-4 h-4 text-primary" />
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-gray-300 hover:text-white hover:bg-white/10"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </Button>
            </>
          ) : (
            <>
              <Link to="/login">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-gray-200 hover:text-white hover:bg-white/10"
                >
                  Login
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Register
                </Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="md:hidden flex items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="p-2 rounded-lg text-gray-200 hover:bg-white/10"
          >
            {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button
            type="button"
            className="p-2 rounded-lg text-gray-200 hover:bg-white/10"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="md:hidden bg-secondary-dark border-t border-white/10 px-4 py-4 space-y-3">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm text-gray-200 hover:text-primary"
          >
            Home
          </Link>
          <Link
            to="/explore"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm text-gray-200 hover:text-primary"
          >
            Explore Services
          </Link>
          <Link
            to="/explore?view=map"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm text-gray-200 hover:text-primary"
          >
            Map View
          </Link>
          {(!user || user.role !== "PROVIDER") && (
            <Link
              to="/register?role=PROVIDER"
              onClick={() => setMobileOpen(false)}
              className="block py-2 text-sm text-gray-200 hover:text-primary"
            >
              Become a Provider
            </Link>
          )}
          <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  to={getDashboardPath()}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 py-2 text-sm font-medium text-primary"
                >
                  <UserIcon className="w-4 h-4" />
                  {user.full_name} — Dashboard
                </Link>
                <Button variant="danger" size="sm" onClick={handleLogout} className="w-full">
                  <LogOut className="w-4 h-4" />
                  Logout
                </Button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" size="sm" className="w-full">
                    Login
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" size="sm" className="w-full">
                    Register
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
