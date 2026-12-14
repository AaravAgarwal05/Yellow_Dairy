import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { MapPin, Save } from "lucide-react";
import {
  categoriesApi,
  providerDashboardApi,
  providersApi,
} from "../../services/endpoints";
import { getApiErrorMessage } from "../../services/api";
import { MP_CITIES } from "../../utils/constants";
import {
  Button,
  Card,
  Input,
  Select,
  Skeleton,
  Textarea,
} from "../../components/common/UI";
import { LocationPickerMap } from "../../components/maps/ProviderMap";

const providerSchema = z.object({
  business_name: z.string().min(2, "Business name is required"),
  category_id: z.coerce.number().min(1, "Select a service category"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  experience_years: z.coerce.number().min(0, "Cannot be negative").max(70),
  visiting_charge: z.coerce.number().min(0, "Cannot be negative").max(100000),
  phone: z
    .string()
    .regex(/^(?:\+91[\-\s]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  address: z.string().min(5, "Address is required"),
  locality: z.string().min(2, "Locality is required"),
  city: z.string().min(2, "City is required"),
  district: z.string().min(2, "District is required"),
  pincode: z.string().regex(/^\d{6}$/, "Pincode must be 6 digits"),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  working_hours: z.string().min(3, "Working hours are required"),
  availability: z.enum(["AVAILABLE", "BUSY", "ON_LEAVE"]),
  profile_image_url: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

type ProviderFormValues = z.infer<typeof providerSchema>;

export function ProviderProfileFormPage({ mode }: { mode: "create" | "edit" }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: categories } = useQuery({
    queryKey: ["categories"],
    queryFn: categoriesApi.list,
  });

  const { data: dashboard, isLoading: loadingDashboard } = useQuery({
    queryKey: ["provider-dashboard"],
    queryFn: providerDashboardApi.getDashboard,
  });

  const existingProvider = dashboard?.provider;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<ProviderFormValues>({
    resolver: zodResolver(providerSchema),
    defaultValues: {
      city: "Bhopal",
      district: "Bhopal",
      latitude: 23.2599,
      longitude: 77.4126,
      working_hours: "9:00 AM - 7:00 PM",
      availability: "AVAILABLE",
      experience_years: 2,
      visiting_charge: 199,
    },
  });

  useEffect(() => {
    if (mode === "edit" && existingProvider) {
      reset({
        business_name: existingProvider.business_name,
        category_id: existingProvider.category_id,
        description: existingProvider.description,
        experience_years: existingProvider.experience_years,
        visiting_charge: existingProvider.visiting_charge,
        phone: existingProvider.phone,
        email: existingProvider.email || "",
        address: existingProvider.address,
        locality: existingProvider.locality,
        city: existingProvider.city,
        district: existingProvider.district,
        pincode: existingProvider.pincode,
        latitude: existingProvider.latitude,
        longitude: existingProvider.longitude,
        working_hours: existingProvider.working_hours,
        availability: existingProvider.availability,
        profile_image_url: existingProvider.profile_image_url || "",
      });
    }
  }, [mode, existingProvider, reset]);

  const lat = Number(watch("latitude") || 23.2599);
  const lng = Number(watch("longitude") || 77.4126);

  const mutation = useMutation({
    mutationFn: async (values: ProviderFormValues) => {
      const payload = {
        ...values,
        email: values.email || null,
        profile_image_url: values.profile_image_url || null,
      };
      if (mode === "edit" && existingProvider) {
        return providersApi.update(existingProvider.id, payload);
      }
      return providersApi.create(payload);
    },
    onSuccess: () => {
      toast.success(
        mode === "edit"
          ? "Provider profile updated!"
          : "Provider profile created and listed in Yellow Diary!"
      );
      queryClient.invalidateQueries({ queryKey: ["provider-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["providers"] });
      navigate("/provider/dashboard");
    },
    onError: (err) => toast.error(getApiErrorMessage(err, "Failed to save profile.")),
  });

  if (loadingDashboard && mode === "edit") {
    return <Skeleton className="h-96" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal">
          {mode === "edit" ? "Edit Provider Profile" : "Create Provider Profile"}
        </h1>
        <p className="text-sm text-muted mt-0.5">
          Provide accurate business, pricing, and location details for citizens.
        </p>
      </div>

      <Card className="p-6 sm:p-8">
        <form
          onSubmit={handleSubmit((vals) => mutation.mutate(vals))}
          className="space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Business / Provider Name *
              </label>
              <Input placeholder="e.g. Sharma Electricals" {...register("business_name")} />
              {errors.business_name && (
                <p className="text-xs text-danger mt-1">{errors.business_name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Service Category *
              </label>
              <Select {...register("category_id")}>
                <option value="">Select Category</option>
                {categories?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              {errors.category_id && (
                <p className="text-xs text-danger mt-1">{errors.category_id.message}</p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-charcoal mb-1">
              Service Description *
            </label>
            <Textarea
              rows={3}
              placeholder="Describe your expertise, types of repairs, and service areas..."
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-danger mt-1">{errors.description.message}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Experience (Years) *
              </label>
              <Input type="number" min={0} {...register("experience_years")} />
              {errors.experience_years && (
                <p className="text-xs text-danger mt-1">{errors.experience_years.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Visiting Charge (₹ INR) *
              </label>
              <Input type="number" min={0} {...register("visiting_charge")} />
              {errors.visiting_charge && (
                <p className="text-xs text-danger mt-1">{errors.visiting_charge.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Availability *
              </label>
              <Select {...register("availability")}>
                <option value="AVAILABLE">Available</option>
                <option value="BUSY">Busy</option>
                <option value="ON_LEAVE">On Leave</option>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Contact Phone *
              </label>
              <Input placeholder="9876543210" {...register("phone")} />
              {errors.phone && (
                <p className="text-xs text-danger mt-1">{errors.phone.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Business Email (Optional)
              </label>
              <Input type="email" placeholder="contact@business.in" {...register("email")} />
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Working Hours *
              </label>
              <Input placeholder="9:00 AM - 7:00 PM" {...register("working_hours")} />
              {errors.working_hours && (
                <p className="text-xs text-danger mt-1">{errors.working_hours.message}</p>
              )}
            </div>
          </div>

          {/* Address */}
          <div className="pt-4 border-t border-gray-100 space-y-4">
            <h2 className="text-base font-bold text-charcoal flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary" />
              Address & Map Coordinates
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-charcoal mb-1">
                  Street Address *
                </label>
                <Input placeholder="Shop 14, Zone-II, MP Nagar" {...register("address")} />
                {errors.address && (
                  <p className="text-xs text-danger mt-1">{errors.address.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-charcoal mb-1">
                  Locality / Area *
                </label>
                <Input placeholder="e.g. MP Nagar, Vijay Nagar" {...register("locality")} />
                {errors.locality && (
                  <p className="text-xs text-danger mt-1">{errors.locality.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-charcoal mb-1">
                  City *
                </label>
                <Select
                  {...register("city")}
                  onChange={(e) => {
                    const cityName = e.target.value;
                    setValue("city", cityName);
                    const found = MP_CITIES.find((c) => c.name === cityName);
                    if (found) {
                      setValue("district", found.district);
                      setValue("latitude", found.latitude);
                      setValue("longitude", found.longitude);
                    }
                  }}
                >
                  {MP_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="block text-sm font-medium text-charcoal mb-1">
                  District *
                </label>
                <Input {...register("district")} />
                {errors.district && (
                  <p className="text-xs text-danger mt-1">{errors.district.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-charcoal mb-1">
                  Pincode (6 digits) *
                </label>
                <Input placeholder="462011" maxLength={6} {...register("pincode")} />
                {errors.pincode && (
                  <p className="text-xs text-danger mt-1">{errors.pincode.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-charcoal mb-1">
                  Latitude *
                </label>
                <Input type="number" step="any" {...register("latitude")} />
              </div>
              <div>
                <label className="block text-sm font-medium text-charcoal mb-1">
                  Longitude *
                </label>
                <Input type="number" step="any" {...register("longitude")} />
              </div>
            </div>

            <div>
              <p className="text-xs text-muted mb-2">
                Click anywhere on the map to pin your exact service location:
              </p>
              <LocationPickerMap
                latitude={Number.isFinite(lat) ? lat : 23.2599}
                longitude={Number.isFinite(lng) ? lng : 77.4126}
                onChange={(newLat, newLng) => {
                  setValue("latitude", newLat);
                  setValue("longitude", newLng);
                }}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/provider/dashboard")}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="lg" disabled={mutation.isPending}>
              <Save className="w-4 h-4" />
              {mutation.isPending ? "Saving..." : "Save Provider Profile"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
