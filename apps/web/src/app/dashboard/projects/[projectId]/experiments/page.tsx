"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Plus, FlaskConical } from "lucide-react";
import { coreApi, ApiError } from "@/lib/apiClient";
import { Modal } from "@/components/dashboard/Modal";
import { FormField } from "@/components/forms/FormField";
import { FormError } from "@/components/forms/FormError";
import { FloatingActionButton } from "@/components/dashboard/FloatingActionButton";

interface FlagOption {
  id: string;
  key: string;
  name: string;
}

interface Experiment {
  id: string;
  name: string;
  status: string;
  trafficAllocation: number;
  flag: { key: string; name: string };
}

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "text-text-muted",
  RUNNING: "text-accent",
  PAUSED: "text-warning",
  COMPLETED: "text-primary",
  ARCHIVED: "text-text-muted",
};

export default function ExperimentsPage() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [flags, setFlags] = useState<FlagOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  function load() {
    setLoading(true);
    Promise.all([
      coreApi.get<Experiment[]>(`/projects/${params.projectId}/experiments`),
      coreApi.get<FlagOption[]>(`/projects/${params.projectId}/flags`),
    ])
      .then(([exps, fl]) => {
        setExperiments(exps);
        setFlags(fl);
      })
      .finally(() => setLoading(false));
  }

  useEffect(load, [params.projectId]);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-text">Experiments</h2>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 rounded-rlz bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          <Plus size={16} /> New experiment
        </button>
      </div>

      {loading ? (
        <div className="mt-8 text-sm text-text-muted">Loading experiments…</div>
      ) : experiments.length === 0 ? (
        <div className="mt-8 rounded-rlz border border-dashed border-border p-10 text-center">
          <FlaskConical className="mx-auto text-text-muted" size={26} />
          <p className="mt-3 text-sm text-text-muted">No experiments yet. Turn a flag into an A/B test.</p>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-2">
          {experiments.map((exp) => (
            <button
              key={exp.id}
              onClick={() => router.push(`/dashboard/projects/${params.projectId}/experiments/${exp.id}`)}
              className="flex items-center justify-between rounded-rlz border border-border bg-surface p-4 text-left transition-colors hover:border-primary"
            >
              <div>
                <div className="font-medium text-text">{exp.name}</div>
                <div className="font-mono text-xs text-text-muted">flag: {exp.flag.key} · {exp.trafficAllocation}% traffic</div>
              </div>
              <span className={`text-sm font-medium ${STATUS_COLOR[exp.status]}`}>{exp.status}</span>
            </button>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateExperimentModal
          projectId={params.projectId}
          flags={flags}
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            load();
          }}
        />
      )}

      <FloatingActionButton actions={[{ label: "New experiment", icon: <Plus size={15} />, onClick: () => setShowCreate(true) }]} />
    </div>
  );
}

function CreateExperimentModal({
  projectId,
  flags,
  onClose,
  onCreated,
}: {
  projectId: string;
  flags: FlagOption[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [form, setForm] = useState({ flagId: flags[0]?.id ?? "", name: "", hypothesis: "", trafficAllocation: 100 });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.flagId) {
      setError("Create a flag first — experiments are attached to a flag.");
      return;
    }
    setLoading(true);
    try {
      await coreApi.post(`/projects/${projectId}/experiments`, form);
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title="New experiment" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormError message={error} />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-text">Flag</label>
          <select
            value={form.flagId}
            onChange={(e) => setForm({ ...form, flagId: e.target.value })}
            className="rounded-[8px] border border-border bg-bg px-3 py-2.5 text-sm text-text"
          >
            {flags.map((f) => (
              <option key={f.id} value={f.id}>{f.name} ({f.key})</option>
            ))}
          </select>
        </div>
        <FormField id="name" label="Experiment name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <FormField
          id="hypothesis"
          label="Hypothesis (optional)"
          value={form.hypothesis}
          onChange={(e) => setForm({ ...form, hypothesis: e.target.value })}
        />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-text">Traffic allocation: {form.trafficAllocation}%</label>
          <input
            type="range"
            min={1}
            max={100}
            value={form.trafficAllocation}
            onChange={(e) => setForm({ ...form, trafficAllocation: Number(e.target.value) })}
            className="accent-primary"
          />
        </div>
        <button type="submit" disabled={loading} className="rounded-rlz bg-primary py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60">
          {loading ? "Creating…" : "Create experiment"}
        </button>
      </form>
    </Modal>
  );
}
