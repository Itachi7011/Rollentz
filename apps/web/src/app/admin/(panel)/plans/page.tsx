"use client";

import { useEffect, useState } from "react";
import { adminApi, ApiError } from "@/lib/apiClient";

interface Plan {
  id: string;
  tier: string;
  name: string;
  priceMonthlyCents: number;
  priceYearlyCents: number;
  maxProjects: number;
  maxEnvironmentsPerProject: number;
  maxFlagsPerProject: number;
  maxSeats: number;
  maxMonthlyEvaluations: number;
  maxExperiments: number;
}

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [savingTier, setSavingTier] = useState<string | null>(null);

  function load() {
    adminApi.get<Plan[]>("/plans").then(setPlans);
  }

  useEffect(load, []);

  async function handleSave(plan: Plan) {
    setError(null);
    setSavingTier(plan.tier);
    try {
      await adminApi.patch(`/plans/${plan.tier}`, {
        name: plan.name,
        priceMonthlyCents: plan.priceMonthlyCents,
        maxProjects: plan.maxProjects,
        maxEnvironmentsPerProject: plan.maxEnvironmentsPerProject,
        maxFlagsPerProject: plan.maxFlagsPerProject,
        maxSeats: plan.maxSeats,
        maxMonthlyEvaluations: plan.maxMonthlyEvaluations,
        maxExperiments: plan.maxExperiments,
      });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Has the database been seeded with plans?");
    } finally {
      setSavingTier(null);
    }
  }

  function updateField(tier: string, field: keyof Plan, value: number | string) {
    setPlans((prev) => prev.map((p) => (p.tier === tier ? { ...p, [field]: value } : p)));
  }

  return (
    <div>
      <h1 className="font-display text-xl font-semibold text-text">Plans</h1>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}

      {plans.length === 0 ? (
        <p className="mt-6 text-sm text-text-muted">No plans found — run the database seed script to create FREE/STARTER/PRO/ENTERPRISE.</p>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          {plans.map((plan) => (
            <div key={plan.tier} className="rounded-rlz border border-border bg-surface p-5">
              <h2 className="font-display font-semibold text-text">{plan.tier}</h2>
              <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <NumberField label="Price / mo (cents)" value={plan.priceMonthlyCents} onChange={(v) => updateField(plan.tier, "priceMonthlyCents", v)} />
                <NumberField label="Max projects" value={plan.maxProjects} onChange={(v) => updateField(plan.tier, "maxProjects", v)} />
                <NumberField label="Max environments/project" value={plan.maxEnvironmentsPerProject} onChange={(v) => updateField(plan.tier, "maxEnvironmentsPerProject", v)} />
                <NumberField label="Max flags/project" value={plan.maxFlagsPerProject} onChange={(v) => updateField(plan.tier, "maxFlagsPerProject", v)} />
                <NumberField label="Max seats" value={plan.maxSeats} onChange={(v) => updateField(plan.tier, "maxSeats", v)} />
                <NumberField label="Max experiments" value={plan.maxExperiments} onChange={(v) => updateField(plan.tier, "maxExperiments", v)} />
                <NumberField label="Max evaluations/mo" value={plan.maxMonthlyEvaluations} onChange={(v) => updateField(plan.tier, "maxMonthlyEvaluations", v)} />
              </div>
              <button
                type="button"
                onClick={() => handleSave(plan)}
                disabled={savingTier === plan.tier}
                className="mt-4 rounded-rlz bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-60"
              >
                {savingTier === plan.tier ? "Saving…" : "Save changes"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-text-muted">{label}</span>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="rounded-[8px] border border-border bg-bg px-2.5 py-1.5 text-sm text-text"
      />
    </label>
  );
}
