import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AuthProvider } from "./contexts/AuthContext";
import { PublicLayout } from "./layouts/PublicLayout";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { ProtectedRoute } from "./components/common/ProtectedRoute";

import { HomePage } from "./pages/HomePage";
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
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Toaster position="top-right" richColors closeButton />
          <Routes>
            {/* Public Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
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
                <ProtectedRoute allowedRoles={["ADMIN"]}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/providers" element={<AdminProvidersPage />} />
              <Route path="/admin/verifications" element={<AdminVerificationsPage />} />
              <Route path="/admin/reviews" element={<AdminReviewsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
