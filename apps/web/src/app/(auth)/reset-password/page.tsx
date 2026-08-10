"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { resetPasswordSchema } from "@rollentz/shared";
import { authApi, ApiError } from "@/lib/apiClient";
import { FormField } from "@/components/forms/FormField";
import { FormError } from "@/components/forms/FormError";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [form, setForm] = useState({
    email: searchParams.get("email") ?? "",
    otp: "",
    newPassword: "",
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = resetPasswordSchema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) errs[issue.path.join(".")] = issue.message;
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    try {
      await authApi.post("/reset-password", parsed.data);
      router.push("/login");
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <h1 className="font-display text-2xl font-semibold text-text">Set a new password</h1>
      <p className="mt-1 text-sm text-text-muted">Enter the code we emailed you along with your new password.</p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <FormError message={formError} />
        <FormField
          id="email"
          label="Email"
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          error={fieldErrors.email}
        />
        <FormField
          id="otp"
          label="6-digit code"
          inputMode="numeric"
          maxLength={6}
          value={form.otp}
          onChange={(e) => setForm({ ...form, otp: e.target.value.replace(/\D/g, "") })}
          error={fieldErrors.otp}
        />
        <FormField
          id="newPassword"
          label="New password"
          type="password"
          value={form.newPassword}
          onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
          error={fieldErrors.newPassword}
          autoComplete="new-password"
        />
        <button
          type="submit"
          disabled={loading}
          className="mt-1 rounded-rlz bg-primary py-2.5 text-sm font-medium text-primary-foreground transition-opacity disabled:opacity-60"
        >
          {loading ? "Updating…" : "Update password"}
        </button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
}
