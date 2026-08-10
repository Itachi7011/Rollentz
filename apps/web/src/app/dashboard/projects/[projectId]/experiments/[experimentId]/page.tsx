"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Plus, Play, Pause, CheckCircle2 } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";
import { coreApi, ApiError } from "@/lib/apiClient";
import { createGoalSchema } from "@rollentz/shared";
import { FormError } from "@/components/forms/FormError";

interface Goal {
  id: string;
  name: string;
  eventKey: string;
  isPrimary: boolean;
}

interface Experiment {
  id: string;
  name: string;
  hypothesis: string | null;
  status: string;
  trafficAllocation: number;
  flag: { key: string; name: string; variations: Array<{ id: string; name: string }> };
  goals: Goal[];
}

interface ResultRow {
  variationId: string;
  variationName: string;
  assignmentCount: number;
  goals: Array<{ goalId: string; goalName: string; isPrimary: boolean; conversionCount: number; conversionRate: number }>;
}

const STATUS_FLOW: Record<string, string[]> = {
  DRAFT: ["RUNNING"],
  RUNNING: ["PAUSED", "COMPLETED"],
  PAUSED: ["RUNNING", "ARCHIVED"],
  COMPLETED: ["ARCHIVED"],
  ARCHIVED: [],
};

export default function ExperimentDetailPage() {
  const params = useParams<{ projectId: string; experimentId: string }>();
  const [experiment, setExperiment] = useState<Experiment | null>(null);
  const [results, setResults] = useState<ResultRow[] | null>(null);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalForm, setGoalForm] = useState({ name: "", eventKey: "", isPrimary: false });
  const [goalError, setGoalError] = useState<string | null>(null);

  function load() {
    coreApi.get<Experiment>(`/projects/${params.projectId}/experiments/${params.experimentId}`).then(setExperiment);
    coreApi
      .get<{ variations: ResultRow[] }>(`/projects/${params.projectId}/experiments/${params.experimentId}/results`)
      .then((r) => setResults(r.variations))
      .catch(() => setResults([]));
  }

  useEffect(load, [params.projectId, params.experimentId]);

  async function handleStatusChange(status: string) {
    await coreApi.patch(`/projects/${params.projectId}/experiments/${params.experimentId}/status`, { status });
    load();
  }

  async function handleAddGoal(e: React.FormEvent) {
    e.preventDefault();
    setGoalError(null);
    const parsed = createGoalSchema.safeParse(goalForm);
    if (!parsed.success) {
      setGoalError(parsed.error.issues[0]?.message ?? "Invalid goal");
      return;
    }
    try {
      await coreApi.post(`/projects/${params.projectId}/experiments/${params.experimentId}/goals`, parsed.data);
      setShowGoalForm(false);
      setGoalForm({ name: "", eventKey: "", isPrimary: false });
      load();
    } catch (err) {
      setGoalError(err instanceof ApiError ? err.message : "Something went wrong.");
    }
  }

  if (!experiment) return <div className="text-sm text-text-muted">Loading experiment…</div>;

  const chartData =
    results?.map((r) => {
      const row: Record<string, string | number> = { variation: r.variationName, assignments: r.assignmentCount };
      for (const g of r.goals) row[g.goalName] = Number((g.conversionRate * 100).toFixed(1));
      return row;
    }) ?? [];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-text">{experiment.name}</h2>
          {experiment.hypothesis && <p className="mt-1 max-w-lg text-sm text-text-muted">{experiment.hypothesis}</p>}
          <p className="mt-1 font-mono text-xs text-text-muted">flag: {experiment.flag.key}</p>
        </div>
        <div className="flex gap-2">
          {STATUS_FLOW[experiment.status]?.map((next) => (
            <button
              key={next}
              type="button"
              onClick={() => handleStatusChange(next)}
              className="flex items-center gap-1.5 rounded-rlz border border-border bg-surface px-3 py-2 text-sm text-text hover:bg-surface-alt"
            >
              {next === "RUNNING" && <Play size={14} />}
              {next === "PAUSED" && <Pause size={14} />}
              {next === "COMPLETED" && <CheckCircle2 size={14} />}
              Move to {next.toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-rlz border border-border bg-surface p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-text">Goals</h3>
          <button type="button" onClick={() => setShowGoalForm((v) => !v)} className="flex items-center gap-1.5 text-sm text-primary">
            <Plus size={15} /> Add goal
          </button>
        </div>
        {experiment.goals.length === 0 && !showGoalForm && (
          <p className="mt-2 text-sm text-text-muted">No goals yet — add one to start measuring conversions.</p>
        )}
        <ul className="mt-2 flex flex-col gap-1">
          {experiment.goals.map((g) => (
            <li key={g.id} className="font-mono text-xs text-text-muted">
              {g.name} <span className="text-text">({g.eventKey})</span> {g.isPrimary && <span className="text-primary">· primary</span>}
            </li>
          ))}
        </ul>

        {showGoalForm && (
          <form onSubmit={handleAddGoal} className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
            <FormError message={goalError} />
            <div className="grid grid-cols-2 gap-3">
              <input
                placeholder="Goal name"
                value={goalForm.name}
                onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })}
                className="rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
              />
              <input
                placeholder="event key (e.g. checkout_completed)"
                value={goalForm.eventKey}
                onChange={(e) => setGoalForm({ ...goalForm, eventKey: e.target.value })}
                className="rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-text">
              <input
                type="checkbox"
                checked={goalForm.isPrimary}
                onChange={(e) => setGoalForm({ ...goalForm, isPrimary: e.target.checked })}
              />
              Primary goal
            </label>
            <button type="submit" className="self-start rounded-rlz bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
              Add goal
            </button>
          </form>
        )}
      </div>

      <div className="rounded-rlz border border-border bg-surface p-6">
        <h3 className="font-display text-sm font-semibold text-text">Conversion rate by variation</h3>
        {chartData.length === 0 ? (
          <p className="mt-3 text-sm text-text-muted">No assignments yet — results appear once traffic starts flowing.</p>
        ) : (
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="variation" stroke="var(--color-text-muted)" fontSize={12} />
                <YAxis stroke="var(--color-text-muted)" fontSize={12} unit="%" />
                <Tooltip contentStyle={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 8 }} />
                <Legend />
                {experiment.goals.map((g, i) => (
                  <Bar key={g.id} dataKey={g.name} fill={i === 0 ? "var(--color-primary)" : "var(--color-accent)"} radius={[6, 6, 0, 0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
