"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Plus, Flag as FlagIcon, ToggleLeft, ToggleRight } from "lucide-react";
import { coreApi, ApiError } from "@/lib/apiClient";
import { useProjectContext } from "@/context/ProjectContext";
import { Modal } from "@/components/dashboard/Modal";
import { FormField } from "@/components/forms/FormField";
import { FormError } from "@/components/forms/FormError";
import { FloatingActionButton } from "@/components/dashboard/FloatingActionButton";

interface FlagSummary {
  id: string;
  key: string;
  name: string;
  type: string;
  status: string;
  environmentConfigs: Array<{ environmentId: string; enabled: boolean; rolloutPercentage: number }>;
}

type FlagType = "BOOLEAN" | "STRING" | "NUMBER" | "JSON";

export default function FlagsPage() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const { selectedEnvironmentId } = useProjectContext();
  const [flags, setFlags] = useState<FlagSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  function loadFlags() {
    setLoading(true);
    coreApi
      .get<FlagSummary[]>(`/projects/${params.projectId}/flags`)
      .then(setFlags)
      .finally(() => setLoading(false));
  }

  useEffect(loadFlags, [params.projectId]);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-text">Flags</h2>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 rounded-rlz bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          <Plus size={16} /> New flag
        </button>
      </div>

      {loading ? (
        <div className="mt-8 text-sm text-text-muted">Loading flags…</div>
      ) : flags.length === 0 ? (
        <div className="mt-8 rounded-rlz border border-dashed border-border p-10 text-center">
          <FlagIcon className="mx-auto text-text-muted" size={26} />
          <p className="mt-3 text-sm text-text-muted">No flags yet. Create one to start controlling a rollout.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden rounded-rlz border border-border">
          <table className="w-full text-sm">
            <thead className="bg-surface-alt text-left text-xs uppercase tracking-wide text-text-muted">
              <tr>
                <th className="px-4 py-3">Flag</th>
                <th className="px-4 py-3">Key</th>
                <th className="px-4 py-3">Status (current env)</th>
                <th className="px-4 py-3">Rollout</th>
              </tr>
            </thead>
            <tbody>
              {flags.map((flag) => {
                const config = flag.environmentConfigs.find((c) => c.environmentId === selectedEnvironmentId);
                return (
                  <tr
                    key={flag.id}
                    onClick={() => router.push(`/dashboard/projects/${params.projectId}/flags/${flag.id}`)}
                    className="cursor-pointer border-t border-border bg-surface transition-colors hover:bg-surface-alt"
                  >
                    <td className="px-4 py-3 font-medium text-text">{flag.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-text-muted">{flag.key}</td>
                    <td className="px-4 py-3">
                      {config?.enabled ? (
                        <span className="flex items-center gap-1.5 text-accent"><ToggleRight size={16} /> Enabled</span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-text-muted"><ToggleLeft size={16} /> Disabled</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-text-muted">{config?.rolloutPercentage ?? 0}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <CreateFlagModal
          projectId={params.projectId}
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            loadFlags();
          }}
        />
      )}

      <FloatingActionButton actions={[{ label: "New flag", icon: <Plus size={15} />, onClick: () => setShowCreate(true) }]} />
    </div>
  );
}

function CreateFlagModal({
  projectId,
  onClose,
  onCreated,
}: {
  projectId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [form, setForm] = useState<{ key: string; name: string; description: string; type: FlagType }>({
    key: "",
    name: "",
    description: "",
    type: "BOOLEAN",
  });
  const [variations, setVariations] = useState([
    { id: "on", name: "On", value: "true" },
    { id: "off", name: "Off", value: "false" },
  ]);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function parseValue(raw: string, type: FlagType): unknown {
    if (type === "NUMBER") return Number(raw);
    if (type === "JSON") {
      try {
        return JSON.parse(raw);
      } catch {
        return raw;
      }
    }
    if (type === "BOOLEAN") return raw === "true";
    return raw;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setLoading(true);

    const payloadVariations =
      form.type === "BOOLEAN"
        ? [
            { id: "on", name: "On", value: true },
            { id: "off", name: "Off", value: false },
          ]
        : variations.map((v) => ({ id: v.id, name: v.name, value: parseValue(v.value, form.type) }));

    try {
      await coreApi.post(`/projects/${projectId}/flags`, {
        key: form.key,
        name: form.name,
        description: form.description || undefined,
        type: form.type,
        variations: payloadVariations,
      });
      onCreated();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title="New flag" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormError message={formError} />
        <FormField
          id="key"
          label="Flag key"
          placeholder="new-checkout-flow"
          value={form.key}
          onChange={(e) => setForm({ ...form, key: e.target.value })}
        />
        <FormField
          id="name"
          label="Display name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-text">Type</label>
          <select
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value as FlagType })}
            className="rounded-[8px] border border-border bg-bg px-3 py-2.5 text-sm text-text"
          >
            <option value="BOOLEAN">Boolean (on/off)</option>
            <option value="STRING">String</option>
            <option value="NUMBER">Number</option>
            <option value="JSON">JSON</option>
          </select>
        </div>

        {form.type !== "BOOLEAN" && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-text">Variations</span>
            {variations.map((v, i) => (
              <div key={i} className="flex gap-2">
                <input
                  value={v.name}
                  placeholder="Name"
                  onChange={(e) => {
                    const next = [...variations];
                    next[i] = { ...next[i], name: e.target.value, id: e.target.value.toLowerCase().replace(/\s+/g, "-") };
                    setVariations(next);
                  }}
                  className="w-1/2 rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
                />
                <input
                  value={v.value}
                  placeholder="Value"
                  onChange={(e) => {
                    const next = [...variations];
                    next[i] = { ...next[i], value: e.target.value };
                    setVariations(next);
                  }}
                  className="w-1/2 rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
                />
              </div>
            ))}
            <button
              type="button"
              onClick={() => setVariations([...variations, { id: `v${variations.length}`, name: "", value: "" }])}
              className="self-start text-xs text-primary"
            >
              + Add variation
            </button>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="rounded-rlz bg-primary py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          {loading ? "Creating…" : "Create flag"}
        </button>
      </form>
    </Modal>
  );
}
