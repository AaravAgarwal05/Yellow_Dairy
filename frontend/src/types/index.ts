export type UserRole = "CITIZEN" | "PROVIDER" | "ADMIN" | "SUPER_ADMIN";
export type AvailabilityStatus = "AVAILABLE" | "BUSY" | "ON_LEAVE";
export type VerificationStatus =
  | "UNVERIFIED"
  | "PENDING_VERIFICATION"
  | "VERIFIED"
  | "REJECTED"
  | "REVOKED";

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
  refresh_token?: string | null;
  token_type: string;
  user: User;
}

export interface MPDistrict {
  id: number;
  name: string;
  division: string;
  center_lat: number;
  center_lon: number;
}

export interface IndiaState {
  code: string;
  name: string;
}

export interface IndiaCity {
  name: string;
  code: string;
  state_code: string;
  state_name: string;
  latitude: number;
  longitude: number;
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
  provider_code?: string | null;
  user_id: number;
  owner_name?: string | null;
  category_id: number;
  category?: Category | null;
  business_name: string;
  description: string;
  experience_years: number;
  visiting_charge: number;
  phone: string;
  phone_masked?: boolean;
  email?: string | null;
  address: string;
  locality: string;
  city: string;
  district: string;
  state?: string;
  pincode: string;
  latitude: number;
  longitude: number;
  working_hours: string;
  profile_image_url?: string | null;
  availability: AvailabilityStatus;
  verification_status: VerificationStatus;
  verified_at?: string | null;
  verification_expires_at?: string | null;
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
  tags?: string | null;
  provider_reply?: string | null;
  replied_at?: string | null;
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
  id_proof_type?: string | null;
  id_proof_url?: string | null;
  address_proof_url?: string | null;
  certificate_url?: string | null;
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

export interface AuditLogItem {
  id: number;
  actor_id?: number | null;
  action: string;
  target_entity: string;
  target_id?: number | null;
  details?: string | null;
  created_at: string;
}

export interface SmartSearchResponse {
  category_id?: number | null;
  category_name?: string | null;
  state?: string | null;
  city?: string | null;
  locality?: string | null;
  max_charge?: number | null;
  verified_only: boolean;
  keywords?: string | null;
  source: string;
}

export interface ReviewInsightsResponse {
  provider_id: number;
  review_count: number;
  summary: string;
  key_strengths: string[];
  recurring_feedback: string[];
  positive_pct: number;
  neutral_pct: number;
  negative_pct: number;
  source: string;
}

export interface IssueTriageResponse {
  recommended_category_id?: number | null;
  recommended_category_name?: string | null;
  urgency: "LOW" | "MEDIUM" | "HIGH";
  safety_tips: string[];
  summary: string;
  disclaimer: string;
  source: string;
}
