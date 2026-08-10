"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { forgotPasswordSchema } from "@rollentz/shared";
import { authApi, ApiError } from "@/lib/apiClient";
import { FormField } from "@/components/forms/FormField";
import { FormError } from "@/components/forms/FormError";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) errs[issue.path.join(".")] = issue.message;
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    try {
      await authApi.post("/forgot-password", parsed.data);
      setSent(true);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <>
        <h1 className="font-display text-2xl font-semibold text-text">Check your email</h1>
        <p className="mt-2 text-sm text-text-muted">
          If an account exists for <span className="text-text">{email}</span>, a reset code is on its way.
        </p>
        <button
          type="button"
          onClick={() => router.push(`/reset-password?email=${encodeURIComponent(email)}`)}
          className="mt-6 w-full rounded-rlz bg-primary py-2.5 text-sm font-medium text-primary-foreground"
        >
          I have a code
        </button>
      </>
    );
  }

  return (
    <>
      <h1 className="font-display text-2xl font-semibold text-text">Reset your password</h1>
      <p className="mt-1 text-sm text-text-muted">We'll email you a code to reset it.</p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <FormError message={formError} />
        <FormField
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
          autoComplete="email"
        />
        <button
          type="submit"
          disabled={loading}
          className="mt-1 rounded-rlz bg-primary py-2.5 text-sm font-medium text-primary-foreground transition-opacity disabled:opacity-60"
        >
          {loading ? "Sending…" : "Send reset code"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-text-muted">
        Remembered it?{" "}
        <Link href="/login" className="font-medium text-primary">
          Log in
        </Link>
      </p>
    </>
  );
}
