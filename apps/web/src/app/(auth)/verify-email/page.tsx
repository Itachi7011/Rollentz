"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { verifyEmailSchema } from "@rollentz/shared";
import { authApi, ApiError } from "@/lib/apiClient";
import { FormField } from "@/components/forms/FormField";
import { FormError } from "@/components/forms/FormError";

function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailFromQuery = searchParams.get("email") ?? "";

  const [email, setEmail] = useState(emailFromQuery);
  const [otp, setOtp] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [resendState, setResendState] = useState<"idle" | "sending" | "sent">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = verifyEmailSchema.safeParse({ email, otp });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) errs[issue.path.join(".")] = issue.message;
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    try {
      await authApi.post("/verify-email", parsed.data);
      router.push("/dashboard");
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (!email) {
      setFormError("Enter your email above first.");
      return;
    }
    setResendState("sending");
    try {
      await authApi.post("/resend-otp", { email, purpose: "EMAIL_VERIFICATION" });
      setResendState("sent");
      setTimeout(() => setResendState("idle"), 30_000);
    } catch {
      setResendState("idle");
    }
  }

  return (
    <>
      <h1 className="font-display text-2xl font-semibold text-text">Verify your email</h1>
      <p className="mt-1 text-sm text-text-muted">
        We sent a 6-digit code to your email.{" "}
        <span className="font-mono text-xs">(No SendGrid key configured? Check the auth-service console — it prints the code there.)</span>
      </p>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
        <FormError message={formError} />
        <FormField
          id="email"
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
        />
        <FormField
          id="otp"
          label="6-digit code"
          inputMode="numeric"
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          error={fieldErrors.otp}
        />
        <button
          type="submit"
          disabled={loading}
          className="mt-1 rounded-rlz bg-primary py-2.5 text-sm font-medium text-primary-foreground transition-opacity disabled:opacity-60"
        >
          {loading ? "Verifying…" : "Verify email"}
        </button>
      </form>

      <button
        type="button"
        onClick={handleResend}
        disabled={resendState !== "idle"}
        className="mt-4 w-full text-center text-sm text-primary disabled:text-text-muted"
      >
        {resendState === "sending" && "Sending…"}
        {resendState === "sent" && "Code sent — check your email"}
        {resendState === "idle" && "Resend code"}
      </button>
    </>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={null}>
      <VerifyEmailForm />
    </Suspense>
  );
}
