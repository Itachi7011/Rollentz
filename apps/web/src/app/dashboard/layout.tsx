"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutGrid, LogOut } from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { RolloutMark } from "@/components/RolloutMark";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { authApi } from "@/lib/apiClient";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useCurrentUser();
  const router = useRouter();

  async function handleLogout() {
    await authApi.post("/logout");
    router.push("/login");
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <RolloutMark size={40} percentage={30} />
      </div>
    );
  }

  if (!user) return null; // useCurrentUser already redirected to /login

  return (
    <div className="rollentz-dashboard flex min-h-screen bg-bg">
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-surface sm:flex">
        <Link href="/dashboard" className="flex items-center gap-2 border-b border-border px-5 py-5">
          <RolloutMark size={24} />
          <span className="font-display text-base font-semibold text-text">Rollentz</span>
        </Link>

        <nav className="flex-1 px-3 py-4">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-sm text-text-muted transition-colors hover:bg-surface-alt hover:text-text"
          >
            <LayoutGrid size={16} /> Projects
          </Link>
        </nav>

        <div className="border-t border-border p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium text-text">{user.name}</div>
              <div className="truncate text-xs text-text-muted">{user.email}</div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              className="rounded-[8px] p-1.5 text-text-muted transition-colors hover:bg-surface-alt hover:text-text"
            >
              <LogOut size={16} />
            </button>
          </div>
          <div className="mt-3">
            <ThemeSwitcher />
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-x-hidden">{children}</main>
    </div>
  );
}
