import { api } from "./api";
import type {
  AdminStats,
  AuthResponse,
  AvailabilityStatus,
  Category,
  Provider,
  ProviderDashboardData,
  ProviderListResponse,
  Review,
  ReviewWithProvider,
  User,
  VerificationRequest,
  VerificationStatus,
} from "../types";

export interface ProviderSearchParams {
  q?: string;
  category_id?: number;
  city?: string;
  district?: string;
  min_rating?: number;
  verified_only?: boolean;
  availability?: AvailabilityStatus;
  max_charge?: number;
  latitude?: number;
  longitude?: number;
  radius_km?: number;
  sort_by?: "highest_rated" | "lowest_charge" | "verified_first" | "nearest";
  page?: number;
  limit?: number;
}

export const authApi = {
  register: async (data: {
    full_name: string;
    email: string;
    phone: string;
    password: string;
    role: "CITIZEN" | "PROVIDER";
  }): Promise<AuthResponse> => {
    const res = await api.post<AuthResponse>("/auth/register", data);
    return res.data;
  },
  login: async (data: { email: string; password: string }): Promise<AuthResponse> => {
    const res = await api.post<AuthResponse>("/auth/login", data);
    return res.data;
  },
  me: async (): Promise<User> => {
    const res = await api.get<User>("/auth/me");
    return res.data;
  },
};

export const categoriesApi = {
  list: async (): Promise<Category[]> => {
    const res = await api.get<Category[]>("/categories");
    return res.data;
  },
};

export const providersApi = {
  featured: async (limit = 6): Promise<Provider[]> => {
    const res = await api.get<Provider[]>("/providers/featured", { params: { limit } });
    return res.data;
  },
  search: async (params: ProviderSearchParams): Promise<ProviderListResponse> => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== null)
    );
    const res = await api.get<ProviderListResponse>("/providers", { params: cleanParams });
    return res.data;
  },
  getById: async (id: number): Promise<Provider> => {
    const res = await api.get<Provider>(`/providers/${id}`);
    return res.data;
  },
  create: async (data: Record<string, unknown>): Promise<Provider> => {
    const res = await api.post<Provider>("/providers", data);
    return res.data;
  },
  update: async (id: number, data: Record<string, unknown>): Promise<Provider> => {
    const res = await api.patch<Provider>(`/providers/${id}`, data);
    return res.data;
  },
};

export const reviewsApi = {
  listForProvider: async (providerId: number): Promise<Review[]> => {
    const res = await api.get<Review[]>(`/providers/${providerId}/reviews`);
    return res.data;
  },
  create: async (providerId: number, data: { rating: number; comment: string }): Promise<Review> => {
    const res = await api.post<Review>(`/providers/${providerId}/reviews`, data);
    return res.data;
  },
  myReviews: async (): Promise<ReviewWithProvider[]> => {
    const res = await api.get<ReviewWithProvider[]>("/reviews/me");
    return res.data;
  },
  update: async (reviewId: number, data: { rating?: number; comment?: string }): Promise<Review> => {
    const res = await api.patch<Review>(`/reviews/${reviewId}`, data);
    return res.data;
  },
  remove: async (reviewId: number): Promise<void> => {
    await api.delete(`/reviews/${reviewId}`);
  },
};

export const providerDashboardApi = {
  getDashboard: async (): Promise<ProviderDashboardData> => {
    const res = await api.get<ProviderDashboardData>("/provider/dashboard");
    return res.data;
  },
  updateAvailability: async (availability: AvailabilityStatus): Promise<Provider> => {
    const res = await api.patch<Provider>("/provider/availability", { availability });
    return res.data;
  },
};

export const verificationApi = {
  submitRequest: async (data: {
    description: string;
    reference_number?: string;
    additional_info?: string;
  }): Promise<VerificationRequest> => {
    const res = await api.post<VerificationRequest>("/verification/requests", data);
    return res.data;
  },
  getMyRequest: async (): Promise<VerificationRequest | null> => {
    const res = await api.get<VerificationRequest | null>("/verification/my-request");
    return res.data;
  },
};

export const adminApi = {
  getStats: async (): Promise<AdminStats> => {
    const res = await api.get<AdminStats>("/admin/dashboard");
    return res.data;
  },
  listProviders: async (params?: {
    q?: string;
    verification_status?: VerificationStatus;
    city?: string;
  }): Promise<Provider[]> => {
    const res = await api.get<Provider[]>("/admin/providers", { params });
    return res.data;
  },
  updateProviderStatus: async (
    providerId: number,
    data: {
      verification_status?: VerificationStatus;
      is_active?: boolean;
      admin_remarks?: string;
    }
  ): Promise<Provider> => {
    const res = await api.patch<Provider>(`/admin/providers/${providerId}/status`, data);
    return res.data;
  },
  listVerifications: async (status?: VerificationStatus): Promise<VerificationRequest[]> => {
    const res = await api.get<VerificationRequest[]>("/admin/verifications", {
      params: status ? { status } : undefined,
    });
    return res.data;
  },
  decideVerification: async (
    requestId: number,
    data: { status: "VERIFIED" | "REJECTED"; admin_remarks?: string }
  ): Promise<VerificationRequest> => {
    const res = await api.patch<VerificationRequest>(`/admin/verifications/${requestId}`, data);
    return res.data;
  },
  listReviews: async (params?: { q?: string; flagged_only?: boolean }): Promise<ReviewWithProvider[]> => {
    const res = await api.get<ReviewWithProvider[]>("/admin/reviews", { params });
    return res.data;
  },
  deleteReview: async (reviewId: number): Promise<void> => {
    await api.delete(`/admin/reviews/${reviewId}`);
  },
};
