import React from "react";
import {
  Bug,
  Car,
  CheckCircle2,
  Clock,
  Droplets,
  Filter,
  Hammer,
  Paintbrush,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Wind,
  Wrench,
  XCircle,
  Zap,
} from "lucide-react";
import { cn } from "../../utils/cn";
import type { AvailabilityStatus, VerificationStatus } from "../../types";

export const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "outline" | "ghost" | "danger" | "success";
    size?: "sm" | "md" | "lg";
  }
>(({ className, variant = "primary", size = "md", ...props }, ref) => {
  const variants = {
    primary: "bg-primary text-charcoal hover:bg-[#eab832] font-semibold shadow-sm",
    secondary: "bg-charcoal text-white hover:bg-secondary-dark dark:bg-white/10 dark:hover:bg-white/20 font-medium shadow-sm",
    outline: "border border-gray-300 dark:border-white/15 bg-white dark:bg-[#202124] text-charcoal dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-white/5 font-medium",
    ghost: "text-charcoal dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/10 font-medium",
    danger: "bg-danger text-white hover:bg-[#c53838] font-medium shadow-sm",
    success: "bg-success text-white hover:bg-[#1a6e4a] font-medium shadow-sm",
  };
  const sizes = {
    sm: "h-8 px-3 text-xs rounded-lg",
    md: "h-10 px-4 text-sm rounded-lg",
    lg: "h-12 px-6 text-base rounded-xl",
  };

  return (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center gap-2 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/60 disabled:opacity-50 disabled:pointer-events-none",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
});
Button.displayName = "Button";

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "bg-white dark:bg-[#1c1d21] rounded-xl border border-gray-200/80 dark:border-white/10 shadow-sm",
        className
      )}
    >
      {children}
    </div>
  );
}

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "w-full h-10 px-3 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#141518] text-sm text-charcoal dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "w-full h-10 px-3 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#141518] text-sm text-charcoal dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "w-full p-3 rounded-lg border border-gray-300 dark:border-white/15 bg-white dark:bg-[#141518] text-sm text-charcoal dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  if (status === "VERIFIED") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-success border border-emerald-200">
        <ShieldCheck className="w-3.5 h-3.5" />
        Verified
      </span>
    );
  }
  if (status === "PENDING_VERIFICATION") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
        <Clock className="w-3.5 h-3.5" />
        Pending Review
      </span>
    );
  }
  if (status === "REJECTED" || status === "REVOKED") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-danger border border-red-200">
        <XCircle className="w-3.5 h-3.5" />
        {status === "REVOKED" ? "Revoked" : "Rejected"}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
      <ShieldAlert className="w-3.5 h-3.5" />
      Unverified
    </span>
  );
}

export function AvailabilityBadge({ status }: { status: AvailabilityStatus }) {
  if (status === "AVAILABLE") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-success">
        <span className="w-1.5 h-1.5 rounded-full bg-success" />
        Available
      </span>
    );
  }
  if (status === "BUSY") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        Busy
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
      <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
      On Leave
    </span>
  );
}

export function StarRating({
  rating,
  count,
  size = "sm",
}: {
  rating: number;
  count?: number;
  size?: "sm" | "md";
}) {
  const iconClass = size === "sm" ? "w-4 h-4" : "w-5 h-5";
  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              iconClass,
              star <= Math.round(rating)
                ? "fill-primary text-primary"
                : "fill-gray-200 text-gray-200"
            )}
          />
        ))}
      </div>
      <span className="text-sm font-semibold text-charcoal dark:text-gray-100">{rating.toFixed(1)}</span>
      {count !== undefined && (
        <span className="text-xs text-muted dark:text-gray-400">({count})</span>
      )}
    </div>
  );
}

export function CategoryIcon({
  name,
  className = "w-5 h-5",
}: {
  name?: string;
  className?: string;
}) {
  const map: Record<string, React.ComponentType<{ className?: string }>> = {
    Zap,
    Droplets,
    Hammer,
    Wind,
    Wrench,
    Paintbrush,
    Sparkles,
    Car,
    Filter,
    Bug,
  };
  const Icon = (name && map[name]) || Wrench;
  return <Icon className={className} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-gray-200/80 dark:bg-white/10", className)} />;
}

export function EmptyState({
  icon: Icon = CheckCircle2,
  title,
  description,
  action,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4 bg-white dark:bg-[#1c1d21] rounded-xl border border-dashed border-gray-300 dark:border-white/15">
      <div className="w-12 h-12 rounded-full bg-primary/15 text-charcoal dark:text-primary flex items-center justify-center mb-3">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-charcoal dark:text-gray-100">{title}</h3>
      <p className="text-sm text-muted dark:text-gray-400 mt-1 max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  variant = "danger",
  isLoading = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  variant?: "danger" | "success" | "primary";
  isLoading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white dark:bg-[#1c1d21] rounded-xl max-w-md w-full p-6 shadow-xl border border-gray-200 dark:border-white/15">
        <h3 className="text-lg font-bold text-charcoal dark:text-gray-100">{title}</h3>
        <p className="text-sm text-muted dark:text-gray-400 mt-2">{description}</p>
        <div className="flex items-center justify-end gap-3 mt-6">
          <Button variant="outline" onClick={onCancel} disabled={isLoading}>
            Cancel
          </Button>
          <Button variant={variant} onClick={onConfirm} disabled={isLoading}>
            {isLoading ? "Processing..." : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
