"use client";

import { useAdminUser } from "@/hooks/useAdminUser";

export default function AdminProfilePage() {
  const { admin } = useAdminUser();
  if (!admin) return null;

  return (
    <div>
      <h1 className="font-display text-xl font-semibold text-text">Profile</h1>
      <div className="mt-6 max-w-md rounded-rlz border border-border bg-surface p-6">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground">
          {admin.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="mt-3">
          <div className="font-medium text-text">{admin.name}</div>
          <div className="text-sm text-text-muted">{admin.email}</div>
          <div className="mt-2 inline-block rounded-full bg-surface-alt px-2.5 py-1 text-xs text-text-muted">
            {admin.platformRole.replace("_", " ")}
          </div>
        </div>
      </div>
    </div>
  );
}
