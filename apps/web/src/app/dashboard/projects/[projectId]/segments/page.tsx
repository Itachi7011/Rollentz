"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Plus, Users, Trash2 } from "lucide-react";
import { coreApi, ApiError } from "@/lib/apiClient";
import { Modal } from "@/components/dashboard/Modal";
import { FormField } from "@/components/forms/FormField";
import { FormError } from "@/components/forms/FormError";
import { FloatingActionButton } from "@/components/dashboard/FloatingActionButton";

interface SegmentRuleRow {
  attribute: string;
  operator: string;
  value: string;
}

interface Segment {
  id: string;
  name: string;
  description: string | null;
  rules: SegmentRuleRow[];
}

export default function SegmentsPage() {
  const params = useParams<{ projectId: string }>();
  const [segments, setSegments] = useState<Segment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  function load() {
    setLoading(true);
    coreApi.get<Segment[]>(`/projects/${params.projectId}/segments`).then(setSegments).finally(() => setLoading(false));
  }

  useEffect(load, [params.projectId]);

  async function handleDelete(id: string) {
    try {
      await coreApi.delete(`/projects/${params.projectId}/segments/${id}`);
      load();
    } catch (err) {
      console.error(err instanceof ApiError ? err.message : err);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-text">Segments</h2>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 rounded-rlz bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          <Plus size={16} /> New segment
        </button>
      </div>

      {loading ? (
        <div className="mt-8 text-sm text-text-muted">Loading segments…</div>
      ) : segments.length === 0 ? (
        <div className="mt-8 rounded-rlz border border-dashed border-border p-10 text-center">
          <Users className="mx-auto text-text-muted" size={26} />
          <p className="mt-3 text-sm text-text-muted">No segments yet. Build one to reuse across flags.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {segments.map((s) => (
            <div key={s.id} className="rounded-rlz border border-border bg-surface p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display font-semibold text-text">{s.name}</h3>
                  {s.description && <p className="mt-0.5 text-sm text-text-muted">{s.description}</p>}
                </div>
                <button type="button" onClick={() => handleDelete(s.id)} aria-label="Delete segment" className="text-text-muted hover:text-danger">
                  <Trash2 size={15} />
                </button>
              </div>
              <ul className="mt-3 flex flex-col gap-1 font-mono text-xs text-text-muted">
                {s.rules.map((r, i) => (
                  <li key={i}>{r.attribute} {r.operator.toLowerCase()} {String(r.value)}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <CreateSegmentModal
          projectId={params.projectId}
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            load();
          }}
        />
      )}

      <FloatingActionButton actions={[{ label: "New segment", icon: <Plus size={15} />, onClick: () => setShowCreate(true) }]} />
    </div>
  );
}

function CreateSegmentModal({
  projectId,
  onClose,
  onCreated,
}: {
  projectId: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [rules, setRules] = useState<SegmentRuleRow[]>([{ attribute: "", operator: "EQUALS", value: "" }]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await coreApi.post(`/projects/${projectId}/segments`, {
        name,
        description: description || undefined,
        rules: rules.filter((r) => r.attribute && r.value),
      });
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title="New segment" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormError message={error} />
        <FormField id="name" label="Segment name" value={name} onChange={(e) => setName(e.target.value)} />
        <FormField id="description" label="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-text">Rules (all must match)</span>
          {rules.map((r, i) => (
            <div key={i} className="grid grid-cols-3 gap-2">
              <input
                placeholder="attribute"
                value={r.attribute}
                onChange={(e) => {
                  const next = [...rules];
                  next[i] = { ...next[i], attribute: e.target.value };
                  setRules(next);
                }}
                className="rounded-[8px] border border-border bg-bg px-2.5 py-2 text-sm text-text"
              />
              <select
                value={r.operator}
                onChange={(e) => {
                  const next = [...rules];
                  next[i] = { ...next[i], operator: e.target.value };
                  setRules(next);
                }}
                className="rounded-[8px] border border-border bg-bg px-2.5 py-2 text-sm text-text"
              >
                {["EQUALS", "NOT_EQUALS", "IN", "NOT_IN", "CONTAINS", "GREATER_THAN", "LESS_THAN"].map((op) => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
              <input
                placeholder="value"
                value={r.value}
                onChange={(e) => {
                  const next = [...rules];
                  next[i] = { ...next[i], value: e.target.value };
                  setRules(next);
                }}
                className="rounded-[8px] border border-border bg-bg px-2.5 py-2 text-sm text-text"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() => setRules([...rules, { attribute: "", operator: "EQUALS", value: "" }])}
            className="self-start text-xs text-primary"
          >
            + Add rule
          </button>
        </div>

        <button type="submit" disabled={loading} className="rounded-rlz bg-primary py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60">
          {loading ? "Creating…" : "Create segment"}
        </button>
      </form>
    </Modal>
  );
}
