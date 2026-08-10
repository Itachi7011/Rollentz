"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Swal from "sweetalert2";
import { ShieldOff, ShieldCheck, Search } from "lucide-react";
import { adminApi, ApiError } from "@/lib/apiClient";

interface UserRow {
  id: string;
  name: string;
  email: string;
  platformRole: string;
  status: string;
  createdAt: string;
  _count: { memberships: number };
}

function UsersTable() {
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [role, setRole] = useState(searchParams.get("role") ?? "");
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    const query = new URLSearchParams();
    if (search) query.set("search", search);
    if (role) query.set("role", role);
    adminApi
      .get<{ users: UserRow[] }>(`/users?${query.toString()}`)
      .then((data) => setUsers(data.users))
      .finally(() => setLoading(false));
  }

  useEffect(load, [search, role]);

  async function handleBlock(user: UserRow) {
    const result = await Swal.fire({
      icon: "warning",
      title: `Block ${user.name}?`,
      input: "text",
      inputPlaceholder: "Reason for blocking (required)",
      showCancelButton: true,
      confirmButtonText: "Block user",
      confirmButtonColor: "var(--color-danger)",
      background: "var(--color-surface)",
      color: "var(--color-text)",
      inputValidator: (value) => (!value ? "A reason is required" : undefined),
    });

    if (result.isConfirmed) {
      try {
        await adminApi.post(`/users/${user.id}/block`, { reason: result.value });
        load();
      } catch (err) {
        Swal.fire({ icon: "error", title: "Couldn't block user", text: err instanceof ApiError ? err.message : "Something went wrong." });
      }
    }
  }

  async function handleUnblock(user: UserRow) {
    await adminApi.post(`/users/${user.id}/unblock`);
    load();
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email"
            className="rounded-full border border-border bg-bg py-2 pl-9 pr-3 text-sm text-text"
          />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text">
          <option value="">All roles</option>
          <option value="USER">User</option>
          <option value="SUPPORT_ADMIN">Support admin</option>
          <option value="PLATFORM_ADMIN">Platform admin</option>
        </select>
      </div>

      {loading ? (
        <div className="mt-6 text-sm text-text-muted">Loading users…</div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-rlz border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface-alt text-left text-xs uppercase tracking-wide text-text-muted">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Orgs</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-border bg-surface">
                  <td className="px-4 py-3 font-medium text-text">{u.name}</td>
                  <td className="px-4 py-3 text-text-muted">{u.email}</td>
                  <td className="px-4 py-3 text-text-muted">{u.platformRole.replace("_", " ")}</td>
                  <td className="px-4 py-3">
                    <span className={u.status === "BLOCKED" ? "text-danger" : "text-accent"}>{u.status}</span>
                  </td>
                  <td className="px-4 py-3 text-text-muted">{u._count.memberships}</td>
                  <td className="px-4 py-3">
                    {u.status === "BLOCKED" ? (
                      <button
                        type="button"
                        onClick={() => handleUnblock(u)}
                        className="flex items-center gap-1.5 text-xs text-accent hover:underline"
                      >
                        <ShieldCheck size={13} /> Unblock
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleBlock(u)}
                        className="flex items-center gap-1.5 text-xs text-danger hover:underline"
                      >
                        <ShieldOff size={13} /> Block
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <div>
      <h1 className="font-display text-xl font-semibold text-text">Users</h1>
      <div className="mt-6">
        <Suspense fallback={<div className="text-sm text-text-muted">Loading…</div>}>
          <UsersTable />
        </Suspense>
      </div>
    </div>
  );
}
