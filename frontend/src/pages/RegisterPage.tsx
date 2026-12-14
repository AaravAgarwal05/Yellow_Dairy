import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { BookOpen, UserPlus } from "lucide-react";
import { authApi } from "../services/endpoints";
import { getApiErrorMessage } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { Button, Card, Input } from "../components/common/UI";

const registerSchema = z.object({
  full_name: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Enter a valid email address"),
  phone: z
    .string()
    .regex(/^(?:\+91[\-\s]?)?[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Must include at least one uppercase letter")
    .regex(/[a-z]/, "Must include at least one lowercase letter")
    .regex(/\d/, "Must include at least one number")
    .regex(/[^A-Za-z0-9]/, "Must include at least one special character"),
  role: z.enum(["CITIZEN", "PROVIDER"]),
});

type RegisterForm = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { loginWithToken } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get("role") === "PROVIDER" ? "PROVIDER" : "CITIZEN";
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: initialRole,
    },
  });

  const selectedRole = watch("role");

  const onSubmit = async (data: RegisterForm) => {
    setIsSubmitting(true);
    try {
      const res = await authApi.register(data);
      loginWithToken(res.access_token, res.user);
      toast.success("Account created successfully!");
      if (res.user.role === "PROVIDER") {
        navigate("/provider/create-profile", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Registration failed."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-xl bg-primary text-charcoal flex items-center justify-center mx-auto shadow-sm">
            <BookOpen className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-charcoal dark:text-white mt-4">
            Create your Yellow Diary account
          </h1>
          <p className="text-sm text-muted dark:text-gray-400 mt-1">
            Join as a citizen or register your local service business
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Role Selector */}
            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">
                I want to join as
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setValue("role", "CITIZEN")}
                  className={`p-3 rounded-xl border text-left transition ${
                    selectedRole === "CITIZEN"
                      ? "border-primary bg-primary/15 text-charcoal font-semibold"
                      : "border-gray-200 hover:bg-gray-50 text-gray-600"
                  }`}
                >
                  <div className="text-sm font-bold">Citizen</div>
                  <div className="text-xs text-muted mt-0.5">Find & review pros</div>
                </button>
                <button
                  type="button"
                  onClick={() => setValue("role", "PROVIDER")}
                  className={`p-3 rounded-xl border text-left transition ${
                    selectedRole === "PROVIDER"
                      ? "border-primary bg-primary/15 text-charcoal font-semibold"
                      : "border-gray-200 hover:bg-gray-50 text-gray-600"
                  }`}
                >
                  <div className="text-sm font-bold">Service Provider</div>
                  <div className="text-xs text-muted mt-0.5">List your business</div>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Full Name
              </label>
              <Input placeholder="e.g. Aarav Agarwal" {...register("full_name")} />
              {errors.full_name && (
                <p className="text-xs text-danger mt-1">{errors.full_name.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Email Address
              </label>
              <Input type="email" placeholder="you@example.com" {...register("email")} />
              {errors.email && (
                <p className="text-xs text-danger mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Mobile Number (India)
              </label>
              <Input placeholder="9876543210" {...register("phone")} />
              {errors.phone && (
                <p className="text-xs text-danger mt-1">{errors.phone.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Password
              </label>
              <Input
                type="password"
                placeholder="Minimum 8 characters"
                {...register("password")}
              />
              {errors.password && (
                <p className="text-xs text-danger mt-1">{errors.password.message}</p>
              )}
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={isSubmitting}
            >
              <UserPlus className="w-4 h-4" />
              {isSubmitting ? "Creating Account..." : "Create Account"}
            </Button>
          </form>

          <p className="text-center text-sm text-muted dark:text-gray-400 mt-6">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-charcoal dark:text-primary hover:underline">
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
