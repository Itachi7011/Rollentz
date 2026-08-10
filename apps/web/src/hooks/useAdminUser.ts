"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { adminApi, ApiError } from "@/lib/apiClient";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  platformRole: string;
}

export function useAdminUser() {
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    adminApi
      .get<{ admin: AdminUser }>("/me")
      .then(({ admin }) => {
        if (!cancelled) setAdmin(admin);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError) router.push("/admin/login");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  return { admin, loading };
}
