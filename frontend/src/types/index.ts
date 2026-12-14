export type UserRole = "CITIZEN" | "PROVIDER" | "ADMIN";
export type AvailabilityStatus = "AVAILABLE" | "BUSY" | "ON_LEAVE";
export type VerificationStatus =
  | "UNVERIFIED"
  | "PENDING_VERIFICATION"
  | "VERIFIED"
  | "REJECTED";

export interface User {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  icon_name: string;
  is_active: boolean;
  provider_count: number;
}

export interface Provider {
  id: number;
  user_id: number;
  owner_name?: string | null;
  category_id: number;
  category?: Category | null;
  business_name: string;
  description: string;
  experience_years: number;
  visiting_charge: number;
  phone: string;
  email?: string | null;
  address: string;
  locality: string;
  city: string;
  district: string;
  pincode: string;
  latitude: number;
  longitude: number;
  working_hours: string;
  profile_image_url?: string | null;
  availability: AvailabilityStatus;
  verification_status: VerificationStatus;
  avg_rating: number;
  review_count: number;
  weighted_score: number;
  is_active: boolean;
  distance_km?: number | null;
  created_at: string;
  updated_at: string;
}

export interface ProviderListResponse {
  items: Provider[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface ProviderDashboardData {
  has_profile: boolean;
  profile_completion_percent: number;
  provider: Provider | null;
  total_reviews: number;
  avg_rating: number;
}

export interface Review {
  id: number;
  provider_id: number;
  citizen_id: number;
  citizen_name: string;
  rating: number;
  comment: string;
  is_flagged: boolean;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReviewWithProvider extends Review {
  provider_name: string;
  category_name: string;
  provider_city: string;
}

export interface VerificationRequest {
  id: number;
  provider_id: number;
  provider_name: string;
  category_name: string;
  city: string;
  description: string;
  reference_number?: string | null;
  additional_info?: string | null;
  status: VerificationStatus;
  admin_remarks?: string | null;
  reviewed_by?: number | null;
  submitted_at: string;
  reviewed_at?: string | null;
}

export interface ChartItem {
  name: string;
  count: number;
}

export interface AdminStats {
  total_providers: number;
  total_citizens: number;
  total_verified_providers: number;
  pending_verifications: number;
  total_reviews: number;
  avg_platform_rating: number;
  providers_by_category: ChartItem[];
  providers_by_city: ChartItem[];
  verification_distribution: ChartItem[];
  rating_distribution: ChartItem[];
}
