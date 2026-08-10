"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Plus, KeyRound, Webhook as WebhookIcon, Trash2, Copy } from "lucide-react";
import { coreApi, ApiError } from "@/lib/apiClient";
import { useProjectContext } from "@/context/ProjectContext";
import { FormError } from "@/components/forms/FormError";

interface ApiKeySummary {
  id: string;
  name: string;
  type: string;
  keyPrefix: string;
  revokedAt: string | null;
}

interface WebhookSummary {
  id: string;
  url: string;
  events: string[];
  isActive: boolean;
}

export default function SettingsPage() {
  const params = useParams<{ projectId: string }>();
  const { environments, selectedEnvironmentId, setSelectedEnvironmentId, refresh } = useProjectContext();
  const [newEnvName, setNewEnvName] = useState("");
  const [newEnvKey, setNewEnvKey] = useState("");
  const [envError, setEnvError] = useState<string | null>(null);

  async function handleCreateEnv(e: React.FormEvent) {
    e.preventDefault();
    setEnvError(null);
    try {
      await coreApi.post(`/projects/${params.projectId}/environments`, {
        name: newEnvName,
        key: newEnvKey,
        type: "CUSTOM",
      });
      setNewEnvName("");
      setNewEnvKey("");
      refresh();
    } catch (err) {
      setEnvError(err instanceof ApiError ? err.message : "Something went wrong.");
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <section className="rounded-rlz border border-border bg-surface p-6">
        <h3 className="font-display text-sm font-semibold text-text">Environments</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {environments.map((env) => (
            <li key={env.id} className="rounded-full border border-border bg-surface-alt px-3 py-1 font-mono text-xs text-text-muted">
              {env.name} <span className="text-text">({env.key})</span>
            </li>
          ))}
        </ul>
        <form onSubmit={handleCreateEnv} className="mt-4 flex flex-wrap items-end gap-2 border-t border-border pt-4">
          <FormError message={envError} />
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-muted">Name</label>
            <input
              value={newEnvName}
              onChange={(e) => setNewEnvName(e.target.value)}
              className="rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-text-muted">Key</label>
            <input
              value={newEnvKey}
              onChange={(e) => setNewEnvKey(e.target.value.toLowerCase())}
              placeholder="staging"
              className="rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
            />
          </div>
          <button type="submit" className="flex items-center gap-1.5 rounded-rlz bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
            <Plus size={14} /> Add environment
          </button>
        </form>
      </section>

      {selectedEnvironmentId && (
        <ApiKeysSection
          projectId={params.projectId}
          environmentId={selectedEnvironmentId}
          environments={environments}
          onEnvironmentChange={setSelectedEnvironmentId}
        />
      )}

      <WebhooksSection projectId={params.projectId} />
    </div>
  );
}

function ApiKeysSection({
  projectId,
  environmentId,
  environments,
  onEnvironmentChange,
}: {
  projectId: string;
  environmentId: string;
  environments: Array<{ id: string; name: string }>;
  onEnvironmentChange: (id: string) => void;
}) {
  const [keys, setKeys] = useState<ApiKeySummary[]>([]);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyType, setNewKeyType] = useState<"SERVER" | "CLIENT">("SERVER");
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load() {
    coreApi.get<ApiKeySummary[]>(`/projects/${projectId}/environments/${environmentId}/api-keys`).then(setKeys);
  }

  useEffect(load, [projectId, environmentId]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const result = await coreApi.post<{ rawKey: string }>(`/projects/${projectId}/environments/${environmentId}/api-keys`, {
        name: newKeyName,
        type: newKeyType,
      });
      setRevealedKey(result.rawKey);
      setNewKeyName("");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    }
  }

  async function handleRevoke(id: string) {
    await coreApi.delete(`/projects/${projectId}/environments/${environmentId}/api-keys/${id}`);
    load();
  }

  return (
    <section className="rounded-rlz border border-border bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-sm font-semibold text-text">API keys</h3>
        <select
          value={environmentId}
          onChange={(e) => onEnvironmentChange(e.target.value)}
          className="rounded-[8px] border border-border bg-bg px-3 py-1.5 text-sm text-text"
        >
          {environments.map((env) => (
            <option key={env.id} value={env.id}>{env.name}</option>
          ))}
        </select>
      </div>

      {revealedKey && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-[8px] border border-accent/40 bg-accent/10 p-3">
          <code className="truncate text-xs text-text">{revealedKey}</code>
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText(revealedKey)}
            aria-label="Copy key"
            className="shrink-0 text-text-muted hover:text-text"
          >
            <Copy size={15} />
          </button>
        </div>
      )}

      <ul className="mt-3 flex flex-col gap-2">
        {keys.map((k) => (
          <li key={k.id} className="flex items-center justify-between rounded-[8px] border border-border px-3 py-2 text-sm">
            <span className="flex items-center gap-2">
              <KeyRound size={14} className="text-text-muted" />
              {k.name} <span className="font-mono text-xs text-text-muted">{k.keyPrefix}…</span>
              <span className="rounded-full bg-surface-alt px-2 py-0.5 text-xs text-text-muted">{k.type}</span>
            </span>
            {!k.revokedAt && (
              <button type="button" onClick={() => handleRevoke(k.id)} aria-label="Revoke key" className="text-text-muted hover:text-danger">
                <Trash2 size={14} />
              </button>
            )}
          </li>
        ))}
      </ul>

      <form onSubmit={handleCreate} className="mt-4 flex flex-wrap items-end gap-2 border-t border-border pt-4">
        <FormError message={error} />
        <div className="flex flex-col gap-1">
          <label className="text-xs text-text-muted">Key name</label>
          <input
            value={newKeyName}
            onChange={(e) => setNewKeyName(e.target.value)}
            className="rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
          />
        </div>
        <select
          value={newKeyType}
          onChange={(e) => setNewKeyType(e.target.value as "SERVER" | "CLIENT")}
          className="rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
        >
          <option value="SERVER">Server</option>
          <option value="CLIENT">Client</option>
        </select>
        <button type="submit" className="flex items-center gap-1.5 rounded-rlz bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          <Plus size={14} /> Generate key
        </button>
      </form>
    </section>
  );
}

function WebhooksSection({ projectId }: { projectId: string }) {
  const [webhooks, setWebhooks] = useState<WebhookSummary[]>([]);
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);

  const ALL_EVENTS = ["flag.created", "flag.toggled", "flag.rollout_changed", "experiment.status_changed"];

  function load() {
    coreApi.get<WebhookSummary[]>(`/projects/${projectId}/webhooks`).then(setWebhooks);
  }

  useEffect(load, [projectId]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const result = await coreApi.post<{ signingSecret: string }>(`/projects/${projectId}/webhooks`, {
        url,
        events: ALL_EVENTS,
      });
      setRevealedSecret(result.signingSecret);
      setUrl("");
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    }
  }

  async function handleDelete(id: string) {
    await coreApi.delete(`/projects/${projectId}/webhooks/${id}`);
    load();
  }

  return (
    <section className="rounded-rlz border border-border bg-surface p-6">
      <h3 className="font-display text-sm font-semibold text-text">Webhooks</h3>

      {revealedSecret && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-[8px] border border-accent/40 bg-accent/10 p-3">
          <code className="truncate text-xs text-text">{revealedSecret}</code>
          <button type="button" onClick={() => navigator.clipboard.writeText(revealedSecret)} className="shrink-0 text-text-muted hover:text-text">
            <Copy size={15} />
          </button>
        </div>
      )}

      <ul className="mt-3 flex flex-col gap-2">
        {webhooks.map((w) => (
          <li key={w.id} className="flex items-center justify-between rounded-[8px] border border-border px-3 py-2 text-sm">
            <span className="flex items-center gap-2 truncate">
              <WebhookIcon size={14} className="shrink-0 text-text-muted" />
              <span className="truncate">{w.url}</span>
            </span>
            <button type="button" onClick={() => handleDelete(w.id)} aria-label="Delete webhook" className="shrink-0 text-text-muted hover:text-danger">
              <Trash2 size={14} />
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={handleCreate} className="mt-4 flex flex-wrap items-end gap-2 border-t border-border pt-4">
        <FormError message={error} />
        <div className="flex flex-1 flex-col gap-1">
          <label className="text-xs text-text-muted">Endpoint URL</label>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://your-app.com/webhooks/rollentz"
            className="w-full rounded-[8px] border border-border bg-bg px-3 py-2 text-sm text-text"
          />
        </div>
        <button type="submit" className="flex items-center gap-1.5 rounded-rlz bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
          <Plus size={14} /> Add webhook
        </button>
      </form>
    </section>
  );
}
