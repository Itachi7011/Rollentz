"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { adminApi } from "@/lib/apiClient";

interface ServiceHealth {
  name: string;
  url: string;
  status: "up" | "down";
  responseTimeMs: number | null;
}

export default function SystemHealthPage() {
  const [services, setServices] = useState<ServiceHealth[]>([]);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  function load() {
    setLoading(true);
    adminApi
      .get<{ services: ServiceHealth[]; checkedAt: string }>("/system-health")
      .then((data) => {
        setServices(data.services);
        setCheckedAt(data.checkedAt);
      })
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-semibold text-text">System health</h1>
        <button type="button" onClick={load} className="rounded-rlz border border-border px-3 py-1.5 text-sm text-text hover:bg-surface-alt">
          Refresh
        </button>
      </div>
      {checkedAt && <p className="mt-1 text-xs text-text-muted">Last checked {new Date(checkedAt).toLocaleTimeString()}</p>}

      {loading ? (
        <div className="mt-6 text-sm text-text-muted">Checking services…</div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {services.map((s) => (
            <div key={s.name} className="flex items-center justify-between rounded-rlz border border-border bg-surface p-5">
              <div>
                <div className="font-medium text-text">{s.name}</div>
                <div className="font-mono text-xs text-text-muted">{s.url}</div>
              </div>
              <div className="flex items-center gap-2">
                {s.responseTimeMs != null && <span className="font-mono text-xs text-text-muted">{s.responseTimeMs}ms</span>}
                {s.status === "up" ? (
                  <span className="flex items-center gap-1 text-accent"><CheckCircle2 size={16} /> Up</span>
                ) : (
                  <span className="flex items-center gap-1 text-danger"><XCircle size={16} /> Down</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
