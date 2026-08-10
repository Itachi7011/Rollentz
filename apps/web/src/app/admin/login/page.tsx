"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { loginSchema } from "@rollentz/shared";
import { authApi, adminApi, ApiError } from "@/lib/apiClient";
import { RolloutMark } from "@/components/RolloutMark";
import { FormField } from "@/components/forms/FormField";
import { FormError } from "@/components/forms/FormError";

export default function AdminLoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = loginSchema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) errs[issue.path.join(".")] = issue.message;
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    try {
      await authApi.post("/login", parsed.data);
      // Login succeeded, but that only proves valid credentials — confirm
      // this account actually has admin access before landing in the panel.
      await adminApi.get("/me");
      router.push("/admin/dashboard");
    } catch (err) {
      if (err instanceof ApiError && err.errorCode === "NOT_ADMIN") {
        setFormError("This account doesn't have admin access.");
      } else {
        setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-bg px-4 py-12">
      <div className="flex items-center gap-2">
        <RolloutMark size={28} />
        <span className="font-display text-xl font-semibold text-text">Rollentz</span>
      </div>

      <div className="w-full max-w-md rounded-rlz border border-border bg-surface p-8 shadow-sm">
        <div className="flex items-center gap-2 text-text-muted">
          <ShieldCheck size={18} />
          <span className="text-xs font-medium uppercase tracking-wide">Admin access</span>
        </div>
        <h1 className="mt-2 font-display text-2xl font-semibold text-text">Sign in to the admin panel</h1>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
          <FormError message={formError} />
          <FormField
            id="email"
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            error={fieldErrors.email}
            autoComplete="email"
          />
          <FormField
            id="password"
            label="Password"
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            error={fieldErrors.password}
            autoComplete="current-password"
          />
          <button
            type="submit"
            disabled={loading}
            className="mt-1 rounded-rlz bg-primary py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
