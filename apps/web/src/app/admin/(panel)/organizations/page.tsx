"use client";

import { useEffect, useState } from "react";
import { adminApi, ApiError } from "@/lib/apiClient";

interface OrgRow {
  id: string;
  name: string;
  slug: string;
  subscription: { plan: { tier: string; name: string } } | null;
  _count: { memberships: number; projects: number };
}

const TIERS = ["FREE", "STARTER", "PRO", "ENTERPRISE"];

export default function OrganizationsPage() {
  const [orgs, setOrgs] = useState<OrgRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  function load() {
    setLoading(true);
    adminApi
      .get<{ organizations: OrgRow[] }>("/organizations")
      .then((data) => setOrgs(data.organizations))
      .finally(() => setLoading(false));
  }

  useEffect(load, []);

  async function handlePlanChange(orgId: string, planTier: string) {
    setError(null);
    try {
      await adminApi.patch(`/organizations/${orgId}/subscription`, { planTier });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    }
  }

  return (
    <div>
      <h1 className="font-display text-xl font-semibold text-text">Organizations</h1>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      {loading ? (
        <div className="mt-6 text-sm text-text-muted">Loading organizations…</div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-rlz border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface-alt text-left text-xs uppercase tracking-wide text-text-muted">
              <tr>
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Members</th>
                <th className="px-4 py-3">Projects</th>
                <th className="px-4 py-3">Plan</th>
              </tr>
            </thead>
            <tbody>
              {orgs.map((org) => (
                <tr key={org.id} className="border-t border-border bg-surface">
                  <td className="px-4 py-3 font-medium text-text">{org.name}</td>
                  <td className="px-4 py-3 text-text-muted">{org._count.memberships}</td>
                  <td className="px-4 py-3 text-text-muted">{org._count.projects}</td>
                  <td className="px-4 py-3">
                    <select
                      value={org.subscription?.plan.tier ?? "FREE"}
                      onChange={(e) => handlePlanChange(org.id, e.target.value)}
                      className="rounded-[8px] border border-border bg-bg px-2.5 py-1.5 text-sm text-text"
                    >
                      {TIERS.map((tier) => (
                        <option key={tier} value={tier}>{tier}</option>
                      ))}
                    </select>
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
