import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { RolloutMark } from "@/components/RolloutMark";

export const metadata: Metadata = {
  title: "Admin access",
  robots: { index: false, follow: false },
};

export default function AdminSignupPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-bg px-4 py-12 text-center">
      <div className="flex items-center gap-2">
        <RolloutMark size={28} />
        <span className="font-display text-xl font-semibold text-text">Rollentz</span>
      </div>

      <div className="w-full max-w-md rounded-rlz border border-border bg-surface p-8 shadow-sm">
        <ShieldAlert className="mx-auto text-warning" size={28} />
        <h1 className="mt-3 font-display text-xl font-semibold text-text">Admin accounts aren't self-service</h1>
        <p className="mt-3 text-sm text-text-muted">
          For security, new admin access is granted by an existing Platform Admin promoting an existing account —
          there's no public admin signup form. Create a regular account first, then ask a Platform Admin to grant
          you access from the Users panel.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <Link href="/signup" className="rounded-rlz bg-primary py-2.5 text-sm font-medium text-primary-foreground">
            Create a regular account
          </Link>
          <Link href="/admin/login" className="rounded-rlz border border-border py-2.5 text-sm font-medium text-text">
            Already have admin access? Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
