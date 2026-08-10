"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Sparkles, Plus, Trash2, AlertTriangle } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { coreApi, ApiError } from "@/lib/apiClient";
import { useProjectContext } from "@/context/ProjectContext";
import { createTargetingRuleSchema } from "@rollentz/shared";

interface Variation {
  id: string;
  name: string;
  value: unknown;
}

interface TargetingRule {
  id: string;
  priority: number;
  attribute: string | null;
  operator: string;
  value: unknown;
  servedVariationId: string;
  rolloutPercentage: number | null;
}

interface EnvConfig {
  id: string;
  environmentId: string;
  enabled: boolean;
  defaultVariationId: string;
  offVariationId: string;
  rolloutPercentage: number;
  rules: TargetingRule[];
  environment: { key: string; name: string };
}

interface FlagDetail {
  id: string;
  key: string;
  name: string;
  description: string | null;
  type: string;
  variations: Variation[];
  environmentConfigs: EnvConfig[];
}

interface RolloutSuggestion {
  suggestedPercentage: number;
  reasoning: string;
  source: "ai" | "fallback";
}

interface FlagStats {
  totalEvaluations: number;
  hourly: Array<{ hour: string; count: number }>;
  byReason: Array<{ reason: string; count: number }>;
}

export default function FlagDetailPage() {
  const params = useParams<{ projectId: string; flagId: string }>();
  const { selectedEnvironmentId } = useProjectContext();
  const [flag, setFlag] = useState<FlagDetail | null>(null);
  const [suggestion, setSuggestion] = useState<RolloutSuggestion | null>(null);
  const [stats, setStats] = useState<FlagStats | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);

  function loadFlag() {
    coreApi.get<FlagDetail>(`/projects/${params.projectId}/flags/${params.flagId}`).then(setFlag);
  }

  useEffect(loadFlag, [params.projectId, params.flagId]);

  useEffect(() => {
    if (!selectedEnvironmentId) return;
    coreApi
      .get<RolloutSuggestion>(`/projects/${params.projectId}/flags/${params.flagId}/environments/${selectedEnvironmentId}/rollout-suggestion`)
      .then(setSuggestion)
      .catch(() => setSuggestion(null));
    coreApi
      .get<FlagStats>(`/projects/${params.projectId}/flags/${params.flagId}/environments/${selectedEnvironmentId}/stats`)
      .then(setStats)
      .catch(() => setStats(null));
  }, [params.projectId, params.flagId, selectedEnvironmentId]);

  const config = flag?.environmentConfigs.find((c) => c.environmentId === selectedEnvironmentId);

  async function updateConfig(patch: Partial<Pick<EnvConfig, "enabled" | "rolloutPercentage" | "defaultVariationId" | "offVariationId">>) {
    if (!selectedEnvironmentId) return;
    setSavingConfig(true);
    try {
      await coreApi.patch(
        `/projects/${params.projectId}/flags/${params.flagId}/environments/${selectedEnvironmentId}`,
        patch,
      );
      loadFlag();
    } catch (err) {
      console.error(err instanceof ApiError ? err.message : err);
    } finally {
      setSavingConfig(false);
    }
  }

  if (!flag || !config) {
    return <div className="text-sm text-text-muted">Loading flag…</div>;
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="flex items-center gap-3">
          <h2 className="font-display text-xl font-semibold text-text">{flag.name}</h2>
          <span className="rounded-full bg-surface-alt px-2.5 py-0.5 font-mono text-xs text-text-muted">{flag.key}</span>
        </div>
        {flag.description && <p className="mt-1 text-sm text-text-muted">{flag.description}</p>}
      </div>

      <div className="rounded-rlz border border-border bg-surface p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold text-text">
              {config.environment.name} environment
            </h3>
            <p className="text-xs text-text-muted">Enabling serves the rollout below; disabling always serves the off variation.</p>
          </div>
          <label className="rollentz-toggle relative inline-flex cursor-pointer items-center">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => updateConfig({ enabled: e.target.checked })}
              className="peer sr-only"
            />
            <div className="h-6 w-11 rounded-full bg-surface-alt transition-colors peer-checked:bg-accent" />
            <div className="absolute left-1 h-4 w-4 rounded-full bg-white transition-transform peer-checked:translate-x-5" />
          </label>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-text">Rollout percentage</span>
            <span className="font-mono text-text">{config.rolloutPercentage}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={config.rolloutPercentage}
            disabled={savingConfig}
            onChange={(e) => updateConfig({ rolloutPercentage: Number(e.target.value) })}
            className="mt-2 w-full accent-primary"
          />
        </div>

        {suggestion && (
          <div className="mt-5 flex items-start gap-2.5 rounded-[8px] border border-border bg-surface-alt p-3">
            <Sparkles size={16} className="mt-0.5 shrink-0 text-primary" />
            <div className="text-sm">
              <span className="font-medium text-text">
                Suggested next step: {suggestion.suggestedPercentage}%{" "}
                <span className="font-mono text-xs text-text-muted">
                  ({suggestion.source === "ai" ? "AI" : "rule-based"})
                </span>
              </span>
              <p className="mt-0.5 text-text-muted">{suggestion.reasoning}</p>
            </div>
          </div>
        )}
      </div>

      {stats && (
        <div className="rounded-rlz border border-border bg-surface p-6">
          <h3 className="font-display text-sm font-semibold text-text">
            Evaluations, last 24h ({stats.totalEvaluations.toLocaleString()} total)
          </h3>
          <div className="mt-4 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.hourly}>
                <defs>
                  <linearGradient id="evalFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="hour" stroke="var(--color-text-muted)" fontSize={11} />
                <YAxis stroke="var(--color-text-muted)" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 8 }}
                />
                <Area type="monotone" dataKey="count" stroke="var(--color-primary)" fill="url(#evalFill)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <TargetingRulesPanel
        projectId={params.projectId}
        flagId={params.flagId}
        environmentId={selectedEnvironmentId!}
        variations={flag.variations}
        rules={config.rules}
        onChange={loadFlag}
      />
    </div>
  );
}

function TargetingRulesPanel({
  projectId,
  flagId,
  environmentId,
  variations,
  rules,
  onChange,
}: {
  projectId: string;
  flagId: string;
  environmentId: string;
  variations: Variation[];
  rules: TargetingRule[];
  onChange: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    priority: rules.length,
    attribute: "",
    operator: "EQUALS",
    value: "",
    servedVariationId: variations[0]?.id ?? "",
    rolloutPercentage: "",
  });
  const [error, setError] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const payload = {
      priority: form.priority,
      attribute: form.attribute || undefined,
      operator: form.operator,
      value: form.value || undefined,
      servedVariationId: form.servedVariationId,
      rolloutPercentage: form.rolloutPercentage ? Number(form.rolloutPercentage) : undefined,
    };

    const parsed = createTargetingRuleSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid rule");
      return;
    }

    try {
      await coreApi.post(`/projects/${projectId}/flags/${flagId}/environments/${environmentId}/rules`, parsed.data);
      setShowForm(false);
      onChange();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    }
  }

  async function handleDelete(ruleId: string) {
    await coreApi.delete(`/projects/${projectId}/flags/${flagId}/environments/${environmentId}/rules/${ruleId}`);
    onChange();
  }

  return (
    <div className="rounded-rlz border border-border bg-surface p-6">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-sm font-semibold text-text">Targeting rules</h3>
        <button type="button" onClick={() => setShowForm((v) => !v)} className="flex items-center gap-1.5 text-sm text-primary">
          <Plus size={15} /> Add rule
        </button>
      </div>

      {rules.length === 0 && !showForm && (
        <p className="mt-3 text-sm text-text-muted">No rules yet — everyone gets the rollout percentage above.</p>
      )}

      <ul className="mt-3 flex flex-col gap-2">
        {[...rules]
          .sort((a, b) => a.priority - b.priority)
          .map((rule) => (
            <li key={rule.id} className="flex items-center justify-between rounded-[8px] border border-border px-3 py-2 text-sm">
              <span className="font-mono text-xs text-text-muted">
                #{rule.priority} — if {rule.attribute ?? "segment"} {rule.operator.toLowerCase()}{" "}
                {rule.value != null ? JSON.stringify(rule.value) : ""} → serve {rule.servedVariationId}
                {rule.rolloutPercentage != null ? ` (${rule.rolloutPercentage}%)` : ""}
              </span>
              <button type="button" onClick={() => handleDelete(rule.id)} aria-label="Delete rule" className="text-text-muted hover:text-danger">
                <Trash2 size={15} />
              </button>
            </li>
          ))}
      </ul>

      {showForm && (
        <form onSubmit={handleAdd} className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
          {error && (
            <div className="flex items-center gap-2 text-xs text-danger">
              <AlertTriangle size={14} /> {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <input
              placeholder="Attribute (e.g. country)"
              value={form.attribute}
              onChange={(e) => setForm({ ...form, attribute: e.target.value })}
              className="rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
            />
            <select
              value={form.operator}
              onChange={(e) => setForm({ ...form, operator: e.target.value })}
              className="rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
            >
              {["EQUALS", "NOT_EQUALS", "IN", "NOT_IN", "CONTAINS", "GREATER_THAN", "LESS_THAN"].map((op) => (
                <option key={op} value={op}>{op}</option>
              ))}
            </select>
            <input
              placeholder="Value (e.g. US)"
              value={form.value}
              onChange={(e) => setForm({ ...form, value: e.target.value })}
              className="rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
            />
            <select
              value={form.servedVariationId}
              onChange={(e) => setForm({ ...form, servedVariationId: e.target.value })}
              className="rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
            >
              {variations.map((v) => (
                <option key={v.id} value={v.id}>Serve: {v.name}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="self-start rounded-rlz bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            Add rule
          </button>
        </form>
      )}
    </div>
  );
}
