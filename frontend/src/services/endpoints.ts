import { api } from "./api";
import type {
  AdminStats,
  AuditLogItem,
  AuthResponse,
  AvailabilityStatus,
  Category,
  IndiaCity,
  IndiaState,
  IssueTriageResponse,
  MPDistrict,
  Provider,
  ProviderDashboardData,
  ProviderListResponse,
  Review,
  ReviewInsightsResponse,
  ReviewWithProvider,
  SmartSearchResponse,
  User,
  VerificationRequest,
  VerificationStatus,
} from "../types";

export interface ProviderSearchParams {
  q?: string;
  category_id?: number;
  city?: string;
  district?: string;
  state?: string;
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

export const metaApi = {
  districts: async (): Promise<MPDistrict[]> => {
    const res = await api.get<MPDistrict[]>("/meta/districts");
    return res.data;
  },
  states: async (): Promise<IndiaState[]> => {
    const res = await api.get<IndiaState[]>("/meta/states");
    return res.data;
  },
  cities: async (state?: string): Promise<IndiaCity[]> => {
    const res = await api.get<IndiaCity[]>("/meta/cities", {
      params: state ? { state } : undefined,
    });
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
  bounds: async (params: {
    min_lat: number;
    max_lat: number;
    min_lon: number;
    max_lon: number;
    category_id?: number;
    verified_only?: boolean;
  }): Promise<Provider[]> => {
    const res = await api.get<Provider[]>("/providers/bounds", { params });
    return res.data;
  },
  mapHierarchy: async (params: {
    q?: string;
    state?: string;
    city?: string;
    category_id?: number;
    min_rating?: number;
    verified_only?: boolean;
    availability?: AvailabilityStatus;
    max_charge?: number;
  }): Promise<Provider[]> => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "" && v !== null)
    );
    const res = await api.get<Provider[]>("/providers/map-hierarchy", { params: cleanParams });
    return res.data;
  },
  getById: async (idOrCode: number | string): Promise<Provider> => {
    const res = await api.get<Provider>(`/providers/${idOrCode}`);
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
  listForProvider: async (providerRef: number | string): Promise<Review[]> => {
    const res = await api.get<Review[]>(`/providers/${providerRef}/reviews`);
    return res.data;
  },
  create: async (
    providerRef: number | string,
    data: { rating: number; comment: string; tags?: string }
  ): Promise<Review> => {
    const res = await api.post<Review>(`/providers/${providerRef}/reviews`, data);
    return res.data;
  },
  myReviews: async (): Promise<ReviewWithProvider[]> => {
    const res = await api.get<ReviewWithProvider[]>("/reviews/me");
    return res.data;
  },
  update: async (
    reviewId: number,
    data: { rating?: number; comment?: string; tags?: string }
  ): Promise<Review> => {
    const res = await api.patch<Review>(`/reviews/${reviewId}`, data);
    return res.data;
  },
  reply: async (reviewId: number, provider_reply: string): Promise<Review> => {
    const res = await api.patch<Review>(`/reviews/${reviewId}/reply`, { provider_reply });
    return res.data;
  },
  flag: async (reviewId: number): Promise<Review> => {
    const res = await api.post<Review>(`/reviews/${reviewId}/flag`);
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
    id_proof_type?: string;
  }): Promise<VerificationRequest> => {
    const res = await api.post<VerificationRequest>("/verification/requests", data);
    return res.data;
  },
  submitWithDocs: async (formData: FormData): Promise<VerificationRequest> => {
    const res = await api.post<VerificationRequest>("/verification/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  },
  getMyRequest: async (): Promise<VerificationRequest | null> => {
    const res = await api.get<VerificationRequest | null>("/verification/my-request");
    return res.data;
  },
};

export const adminApi = {
  getStats: async (params?: { district?: string; category_id?: number }): Promise<AdminStats> => {
    const res = await api.get<AdminStats>("/admin/dashboard", { params });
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
    data: { status: "VERIFIED" | "REJECTED" | "REVOKED"; admin_remarks?: string }
  ): Promise<VerificationRequest> => {
    const res = await api.patch<VerificationRequest>(`/admin/verifications/${requestId}`, data);
    return res.data;
  },
  listAuditLogs: async (limit = 50): Promise<AuditLogItem[]> => {
    const res = await api.get<AuditLogItem[]>("/admin/audit-logs", { params: { limit } });
    return res.data;
  },
  createCategory: async (data: {
    name: string;
    slug: string;
    description: string;
    icon_name: string;
  }): Promise<Category> => {
    const res = await api.post<Category>("/admin/categories", data);
    return res.data;
  },
  updateCategory: async (
    id: number,
    data: { name?: string; description?: string; icon_name?: string; is_active?: boolean }
  ): Promise<Category> => {
    const res = await api.patch<Category>(`/admin/categories/${id}`, data);
    return res.data;
  },
  runExpiryCheck: async (): Promise<{ expired_count: number }> => {
    const res = await api.post<{ expired_count: number }>("/admin/verifications/expire-check");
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

export const aiApi = {
  parseSearch: async (query: string): Promise<SmartSearchResponse> => {
    const res = await api.post<SmartSearchResponse>("/ai/parse-search", { query });
    return res.data;
  },
  getReviewInsights: async (providerId: number): Promise<ReviewInsightsResponse> => {
    const res = await api.get<ReviewInsightsResponse>(`/ai/providers/${providerId}/review-insights`);
    return res.data;
  },
  triageIssue: async (issue: string): Promise<IssueTriageResponse> => {
    const res = await api.post<IssueTriageResponse>("/ai/triage", { issue });
    return res.data;
  },
};
