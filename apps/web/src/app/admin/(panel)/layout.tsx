"use client";

import { useAdminUser } from "@/hooks/useAdminUser";
import { SidebarProvider } from "@/context/SidebarContext";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminNavbar } from "@/components/admin/AdminNavbar";
import { RolloutMark } from "@/components/RolloutMark";

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const { admin, loading } = useAdminUser();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <RolloutMark size={40} percentage={30} />
      </div>
    );
  }

  if (!admin) return null; // useAdminUser already redirected to /admin/login

  return (
    <SidebarProvider>
      <div className="flex min-h-screen bg-bg">
        <AdminSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <AdminNavbar admin={admin} />
          <main className="flex-1 overflow-x-hidden p-6">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}
