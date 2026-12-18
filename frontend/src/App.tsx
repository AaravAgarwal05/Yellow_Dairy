import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { PublicLayout } from "./layouts/PublicLayout";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { ProtectedRoute } from "./components/common/ProtectedRoute";

import { HomePage } from "./pages/HomePage";
import { CategoriesPage } from "./pages/CategoriesPage";
import { ExplorePage } from "./pages/ExplorePage";
import { ProviderDetailsPage } from "./pages/ProviderDetailsPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";

import { CitizenDashboardPage } from "./pages/citizen/CitizenDashboardPage";
import { MyReviewsPage } from "./pages/citizen/MyReviewsPage";

import { ProviderDashboardPage } from "./pages/provider/ProviderDashboardPage";
import { ProviderProfileFormPage } from "./pages/provider/ProviderProfileFormPage";

import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { AdminProvidersPage } from "./pages/admin/AdminProvidersPage";
import { AdminVerificationsPage } from "./pages/admin/AdminVerificationsPage";
import { AdminReviewsPage } from "./pages/admin/AdminReviewsPage";
import { AdminCategoriesPage } from "./pages/admin/AdminCategoriesPage";
import { AdminAuditLogsPage } from "./pages/admin/AdminAuditLogsPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
          <Toaster position="top-right" richColors closeButton />
          <Routes>
            {/* Public Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/categories" element={<CategoriesPage />} />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/providers/:id" element={<ProviderDetailsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Citizen Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={["CITIZEN"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<CitizenDashboardPage />} />
              <Route path="/my-reviews" element={<MyReviewsPage />} />
            </Route>

            {/* Provider Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={["PROVIDER"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/provider/dashboard" element={<ProviderDashboardPage />} />
              <Route
                path="/provider/create-profile"
                element={<ProviderProfileFormPage mode="create" />}
              />
              <Route
                path="/provider/edit-profile"
                element={<ProviderProfileFormPage mode="edit" />}
              />
            </Route>

            {/* Admin Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={["ADMIN", "SUPER_ADMIN"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/providers" element={<AdminProvidersPage />} />
              <Route path="/admin/verifications" element={<AdminVerificationsPage />} />
              <Route path="/admin/reviews" element={<AdminReviewsPage />} />
              <Route path="/admin/categories" element={<AdminCategoriesPage />} />
              <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
    </MotionConfig>
  );
}

export default App;
