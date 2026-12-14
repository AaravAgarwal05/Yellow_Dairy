import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { BookOpen, LogIn } from "lucide-react";
import { authApi } from "../services/endpoints";
import { getApiErrorMessage } from "../services/api";
import { useAuth } from "../contexts/AuthContext";
import { Button, Card, Input } from "../components/common/UI";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { loginWithToken, getDashboardPath } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    setIsSubmitting(true);
    try {
      const res = await authApi.login(data);
      loginWithToken(res.access_token, res.user);
      toast.success(`Welcome back, ${res.user.full_name}!`);
      const from = (location.state as { from?: { pathname: string } })?.from?.pathname;
      navigate(from || getDashboardPath(res.user.role), { replace: true });
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Login failed. Please check your credentials."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const fillDemo = (email: string, password: string) => {
    setValue("email", email);
    setValue("password", password);
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-xl bg-primary text-charcoal flex items-center justify-center mx-auto shadow-sm">
            <BookOpen className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-charcoal dark:text-white mt-4">
            Sign in to Yellow Diary
          </h1>
          <p className="text-sm text-muted dark:text-gray-400 mt-1">
            Access your citizen, provider, or admin account
          </p>
        </div>

        <Card className="p-6 sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-charcoal dark:text-gray-200 mb-1">
                Email Address
              </label>
              <Input
                type="email"
                placeholder="you@example.com"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-danger mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal dark:text-gray-200 mb-1">
                Password
              </label>
              <Input
                type="password"
                placeholder="••••••••"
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
              <LogIn className="w-4 h-4" />
              {isSubmitting ? "Signing in..." : "Sign In"}
            </Button>
          </form>

          {/* Quick Demo Fill */}
          <div className="mt-6 pt-5 border-t border-gray-100">
            <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2.5">
              Quick Demo Accounts (Development)
            </p>
            <div className="grid grid-cols-3 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fillDemo("citizen@yellowdiary.local", "Citizen@12345")}
              >
                Citizen
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fillDemo("provider@yellowdiary.local", "Provider@12345")}
              >
                Provider
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fillDemo("admin@yellowdiary.local", "Admin@12345")}
              >
                Admin
              </Button>
            </div>
          </div>

          <p className="text-center text-sm text-muted dark:text-gray-400 mt-6">
            New to Yellow Diary?{" "}
            <Link to="/register" className="font-semibold text-charcoal dark:text-primary hover:underline">
              Create an account
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
