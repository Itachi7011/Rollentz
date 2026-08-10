"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Bell, LogOut, UserCircle, HelpCircle, Menu, AlertTriangle } from "lucide-react";
import { useSidebar } from "@/context/SidebarContext";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { NavDropdown, NavDropdownItem } from "@/components/layout/NavDropdown";
import { adminApi, authApi } from "@/lib/apiClient";
import type { AdminUser } from "@/hooks/useAdminUser";

interface ServiceHealth {
  name: string;
  status: "up" | "down";
}

export function AdminNavbar({ admin }: { admin: AdminUser }) {
  const { isExpanded, toggleSidebar } = useSidebar();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [downServices, setDownServices] = useState<ServiceHealth[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    adminApi
      .get<{ services: ServiceHealth[] }>("/system-health")
      .then((data) => setDownServices(data.services.filter((s) => s.status === "down")))
      .catch(() => setDownServices([]));
  }, []);

  async function handleLogout() {
    await authApi.post("/logout");
    router.push("/admin/login");
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (search.trim()) router.push(`/admin/users?search=${encodeURIComponent(search.trim())}`);
  }

  return (
    <header className="rollentz-admin-navbar sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border bg-surface/95 px-4 backdrop-blur-md">
      <button
        type="button"
        onClick={toggleSidebar}
        aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
        className="rollentz-admin-navbar-collapse flex h-9 w-9 items-center justify-center rounded-[8px] text-text-muted transition-all duration-200 hover:scale-105 hover:bg-surface-alt hover:text-text"
      >
        <Menu size={18} />
      </button>

      <form onSubmit={handleSearch} className="rollentz-admin-search relative hidden max-w-xs flex-1 sm:block">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search users, organizations…"
          aria-label="Search"
          className="rollentz-admin-search-input w-full rounded-full border border-border bg-bg py-2 pl-9 pr-3 text-sm text-text outline-none transition-colors focus:border-primary"
        />
      </form>

      <div className="ml-auto flex items-center gap-1.5">
        <ThemeSwitcher />

        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            aria-expanded={notifOpen}
            className="relative flex h-9 w-9 items-center justify-center rounded-[8px] text-text-muted transition-all duration-200 hover:scale-105 hover:bg-surface-alt hover:text-text"
          >
            <Bell size={17} />
            {downServices.length > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-danger text-[10px] font-semibold text-white">
                {downServices.length}
              </span>
            )}
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-72 rounded-rlz border border-border bg-surface p-3 shadow-xl">
              <h3 className="px-1 text-xs font-medium uppercase tracking-wide text-text-muted">Notifications</h3>
              {downServices.length === 0 ? (
                <p className="mt-2 px-1 text-sm text-text-muted">All services healthy.</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-1">
                  {downServices.map((s) => (
                    <li key={s.name} className="flex items-center gap-2 rounded-[8px] px-2 py-1.5 text-sm text-danger">
                      <AlertTriangle size={14} /> {s.name} is unreachable
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <NavDropdown label={isExpanded ? admin.name.split(" ")[0] : "•"}>
          <div className="mb-1 border-b border-border px-3 py-2">
            <div className="text-sm font-medium text-text">{admin.name}</div>
            <div className="text-xs text-text-muted">{admin.email}</div>
            <div className="mt-1 inline-block rounded-full bg-surface-alt px-2 py-0.5 text-[11px] text-text-muted">
              {admin.platformRole.replace("_", " ")}
            </div>
          </div>
          <NavDropdownItem href="/admin/profile" icon={<UserCircle size={16} />} title="Profile" />
          <NavDropdownItem href="/docs" icon={<HelpCircle size={16} />} title="Help" />
          <NavDropdownItem
            href="#"
            icon={<LogOut size={16} />}
            title="Log out"
            onClick={(e) => {
              e.preventDefault();
              handleLogout();
            }}
          />
        </NavDropdown>

        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground shadow-[0_2px_8px_rgba(0,0,0,0.15)] transition-transform duration-200 hover:scale-105">
          {admin.name.slice(0, 1).toUpperCase()}
        </div>
      </div>
    </header>
  );
}
