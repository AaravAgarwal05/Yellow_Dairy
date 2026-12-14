import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Edit3,
  ExternalLink,
  PlusCircle,
  ShieldCheck,
  Star,
} from "lucide-react";
import {
  providerDashboardApi,
  reviewsApi,
  verificationApi,
} from "../../services/endpoints";
import { getApiErrorMessage } from "../../services/api";
import type { AvailabilityStatus } from "../../types";
import { formatDate, formatINR } from "../../utils/cn";
import {
  AvailabilityBadge,
  Button,
  Card,
  EmptyState,
  Input,
  Skeleton,
  StarRating,
  Textarea,
  VerificationBadge,
} from "../../components/common/UI";

export function ProviderDashboardPage() {
  const queryClient = useQueryClient();
  const [verDesc, setVerDesc] = useState("");
  const [verRef, setVerRef] = useState("");
  const [verInfo, setVerInfo] = useState("");
  const [idProofType, setIdProofType] = useState("Masked Aadhaar");
  const [idProofFile, setIdProofFile] = useState<File | null>(null);
  const [addrProofFile, setAddrProofFile] = useState<File | null>(null);
  const [certFile, setCertFile] = useState<File | null>(null);
  const [showVerForm, setShowVerForm] = useState(false);
  const [replyTargetId, setReplyTargetId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");

  const { data: dashboard, isLoading } = useQuery({
    queryKey: ["provider-dashboard"],
    queryFn: providerDashboardApi.getDashboard,
  });

  const provider = dashboard?.provider;

  const { data: myVerReq } = useQuery({
    queryKey: ["my-verification-request"],
    queryFn: verificationApi.getMyRequest,
    enabled: Boolean(provider),
  });

  const { data: reviews } = useQuery({
    queryKey: ["provider-reviews", provider?.id],
    queryFn: () => reviewsApi.listForProvider(provider!.id),
    enabled: Boolean(provider?.id),
  });

  const availabilityMutation = useMutation({
    mutationFn: (status: AvailabilityStatus) =>
      providerDashboardApi.updateAvailability(status),
    onSuccess: () => {
      toast.success("Availability status updated.");
      queryClient.invalidateQueries({ queryKey: ["provider-dashboard"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to update availability.")),
  });

  const verificationMutation = useMutation({
    mutationFn: (formData: FormData) => verificationApi.submitWithDocs(formData),
    onSuccess: () => {
      toast.success("Verification request & KYC documents submitted for admin review!");
      setShowVerForm(false);
      setVerDesc("");
      setVerRef("");
      setVerInfo("");
      setIdProofFile(null);
      setAddrProofFile(null);
      setCertFile(null);
      queryClient.invalidateQueries({ queryKey: ["provider-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["my-verification-request"] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Could not submit verification request.")),
  });

  const replyMutation = useMutation({
    mutationFn: ({ reviewId, text }: { reviewId: number; text: string }) =>
      reviewsApi.reply(reviewId, text),
    onSuccess: () => {
      toast.success("Reply posted!");
      setReplyTargetId(null);
      setReplyText("");
      queryClient.invalidateQueries({ queryKey: ["provider-reviews", provider?.id] });
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to post reply.")),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!dashboard?.has_profile || !provider) {
    return (
      <EmptyState
        icon={PlusCircle}
        title="Complete Your Service Provider Profile"
        description="You haven't created your business listing yet. Create your profile so citizens across Madhya Pradesh can find and contact you."
        action={
          <Link to="/provider/create-profile">
            <Button variant="primary" size="lg">
              <PlusCircle className="w-4 h-4" />
              Create Provider Profile
            </Button>
          </Link>
        }
      />
    );
  }

  const canRequestVerification =
    provider.verification_status === "UNVERIFIED" ||
    provider.verification_status === "REJECTED" ||
    provider.verification_status === "REVOKED";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-charcoal dark:text-white">
            {provider.business_name}
          </h1>
          <p className="text-sm text-muted dark:text-gray-400 mt-0.5">
            {provider.provider_code ? `${provider.provider_code} • ` : ""}
            {provider.category?.name} • {provider.locality}, {provider.city}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to={`/providers/${provider.provider_code || provider.id}`}>
            <Button variant="outline" size="sm">
              <ExternalLink className="w-4 h-4" />
              Public Profile
            </Button>
          </Link>
          <Link to="/provider/edit-profile">
            <Button variant="primary" size="sm">
              <Edit3 className="w-4 h-4" />
              Edit Profile
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <span className="text-xs text-muted dark:text-gray-400 font-medium">Profile Completion</span>
          <p className="text-2xl font-extrabold text-charcoal dark:text-white mt-1">
            {dashboard.profile_completion_percent}%
          </p>
          <div className="w-full h-1.5 bg-gray-200 dark:bg-white/10 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-primary rounded-full"
              style={{ width: `${dashboard.profile_completion_percent}%` }}
            />
          </div>
        </Card>

        <Card className="p-4">
          <span className="text-xs text-muted font-medium">Verification Status</span>
          <div className="mt-2">
            <VerificationBadge status={provider.verification_status} />
          </div>
          <p className="text-xs text-muted mt-2">Admin-controlled badge</p>
        </Card>

        <Card className="p-4">
          <span className="text-xs text-muted dark:text-gray-400 font-medium">Average Rating</span>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-2xl font-extrabold text-charcoal dark:text-white">
              {provider.avg_rating.toFixed(1)}
            </span>
            <Star className="w-5 h-5 fill-primary text-primary" />
          </div>
          <p className="text-xs text-muted dark:text-gray-400 mt-1">{provider.review_count} total reviews</p>
        </Card>

        <Card className="p-4">
          <span className="text-xs text-muted dark:text-gray-400 font-medium">Visiting Charge</span>
          <p className="text-2xl font-extrabold text-charcoal dark:text-white mt-1">
            {formatINR(provider.visiting_charge)}
          </p>
          <div className="mt-1.5">
            <AvailabilityBadge status={provider.availability} />
          </div>
        </Card>
      </div>

      {/* Availability Control + Verification Request */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-bold text-charcoal">Update Availability</h2>
          <p className="text-xs text-muted">
            Let citizens know if you are currently accepting service calls.
          </p>
          <div className="flex flex-wrap gap-2">
            {(["AVAILABLE", "BUSY", "ON_LEAVE"] as AvailabilityStatus[]).map((st) => (
              <Button
                key={st}
                type="button"
                size="sm"
                variant={provider.availability === st ? "primary" : "outline"}
                disabled={availabilityMutation.isPending}
                onClick={() => availabilityMutation.mutate(st)}
              >
                {st === "AVAILABLE" ? "Available" : st === "BUSY" ? "Busy" : "On Leave"}
              </Button>
            ))}
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-charcoal flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" />
              Verification Status
            </h2>
            <VerificationBadge status={provider.verification_status} />
          </div>

          {myVerReq && (
            <div className="p-3 rounded-lg bg-cream text-xs space-y-1">
              <p>
                <span className="font-semibold text-charcoal">Latest Request:</span>{" "}
                {formatDate(myVerReq.submitted_at)}
              </p>
              {myVerReq.admin_remarks && (
                <p className="text-gray-700">
                  <span className="font-semibold">Admin Remarks:</span>{" "}
                  {myVerReq.admin_remarks}
                </p>
              )}
            </div>
          )}

          {canRequestVerification && !showVerForm && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowVerForm(true)}
            >
              {provider.verification_status === "REJECTED"
                ? "Re-submit Verification Request"
                : "Request Verification Badge"}
            </Button>
          )}

          {showVerForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (verDesc.trim().length < 10) {
                  toast.error("Please enter at least 10 characters describing your business.");
                  return;
                }
                const fd = new FormData();
                fd.append("description", verDesc.trim());
                fd.append("id_proof_type", idProofType);
                if (verRef.trim()) fd.append("reference_number", verRef.trim());
                if (verInfo.trim()) fd.append("additional_info", verInfo.trim());
                if (idProofFile) fd.append("id_proof", idProofFile);
                if (addrProofFile) fd.append("address_proof", addrProofFile);
                if (certFile) fd.append("certificate", certFile);
                verificationMutation.mutate(fd);
              }}
              className="space-y-3 pt-2 border-t border-gray-100 dark:border-white/10"
            >
              <div>
                <label className="block text-xs font-medium text-charcoal dark:text-gray-200 mb-1">
                  Business / Identity Description *
                </label>
                <Textarea
                  rows={2}
                  value={verDesc}
                  onChange={(e) => setVerDesc(e.target.value)}
                  placeholder="Describe your shop, work experience, and service area..."
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-charcoal dark:text-gray-200 mb-1">
                    ID Proof Type
                  </label>
                  <select
                    value={idProofType}
                    onChange={(e) => setIdProofType(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#141518] text-xs"
                  >
                    <option value="Masked Aadhaar">Masked Aadhaar</option>
                    <option value="PAN Card">PAN Card</option>
                    <option value="Voter ID">Voter ID</option>
                    <option value="Driving License">Driving License</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-charcoal dark:text-gray-200 mb-1">
                    Optional Shop Reg. / Gumasta No.
                  </label>
                  <Input
                    value={verRef}
                    onChange={(e) => setVerRef(e.target.value)}
                    placeholder="e.g. MP-SHOP-2026-01"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div>
                  <label className="block font-medium text-charcoal dark:text-gray-200 mb-1">
                    Photo ID (PDF/JPG/PNG)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setIdProofFile(e.target.files?.[0] || null)}
                    className="w-full text-[11px]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-charcoal dark:text-gray-200 mb-1">
                    Address Proof
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setAddrProofFile(e.target.files?.[0] || null)}
                    className="w-full text-[11px]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-charcoal dark:text-gray-200 mb-1">
                    Trade Certificate
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(e) => setCertFile(e.target.files?.[0] || null)}
                    className="w-full text-[11px]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-charcoal dark:text-gray-200 mb-1">
                  Additional Notes (Optional)
                </label>
                <Input
                  value={verInfo}
                  onChange={(e) => setVerInfo(e.target.value)}
                  placeholder="Any extra context for admin review"
                />
              </div>
              <div className="flex items-center gap-2 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowVerForm(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={verificationMutation.isPending}
                >
                  {verificationMutation.isPending ? "Submitting..." : "Submit Request"}
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>

      {/* Reviews Received */}
      <Card className="p-6">
        <h2 className="text-lg font-bold text-charcoal dark:text-white mb-4">
          Customer Reviews Received ({provider.review_count})
        </h2>
        {!reviews || reviews.length === 0 ? (
          <p className="text-sm text-muted dark:text-gray-400 py-4">No reviews received yet.</p>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="p-4 rounded-xl border border-gray-100 dark:border-white/10 bg-gray-50/50 dark:bg-white/5 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-charcoal dark:text-white">
                    {rev.citizen_name}
                  </span>
                  <StarRating rating={rev.rating} />
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300">{rev.comment}</p>
                <p className="text-xs text-muted dark:text-gray-400">{formatDate(rev.created_at)}</p>
                {rev.provider_reply ? (
                  <div className="mt-2 pl-3 border-l-2 border-primary text-xs text-gray-600 dark:text-gray-300">
                    <span className="font-bold text-charcoal dark:text-primary">Your Reply: </span>
                    {rev.provider_reply}
                  </div>
                ) : replyTargetId === rev.id ? (
                  <div className="pt-2 space-y-2">
                    <Textarea
                      rows={2}
                      maxLength={500}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a polite public reply..."
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setReplyTargetId(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={replyMutation.isPending}
                        onClick={() =>
                          replyMutation.mutate({ reviewId: rev.id, text: replyText.trim() })
                        }
                      >
                        Post Reply
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setReplyTargetId(rev.id);
                      setReplyText("");
                    }}
                  >
                    Reply to Review
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
