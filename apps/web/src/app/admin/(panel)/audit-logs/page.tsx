"use client";

import { useEffect, useState } from "react";
import { adminApi } from "@/lib/apiClient";

interface AuditLog {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  user: { name: string; email: string } | null;
  organization: { name: string } | null;
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .get<{ logs: AuditLog[] }>("/audit-logs")
      .then((data) => setLogs(data.logs))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h1 className="font-display text-xl font-semibold text-text">Audit logs</h1>

      {loading ? (
        <div className="mt-6 text-sm text-text-muted">Loading logs…</div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-rlz border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface-alt text-left text-xs uppercase tracking-wide text-text-muted">
              <tr>
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Organization</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-t border-border bg-surface">
                  <td className="px-4 py-3 font-mono text-xs text-text-muted">{new Date(log.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3 text-text">{log.user?.name ?? "System"}</td>
                  <td className="px-4 py-3 text-text-muted">{log.action}</td>
                  <td className="px-4 py-3 font-mono text-xs text-text-muted">{log.entityType}</td>
                  <td className="px-4 py-3 text-text-muted">{log.organization?.name ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
