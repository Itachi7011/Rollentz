"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FolderKanban, Plus, Layers, Flag } from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { coreApi, ApiError } from "@/lib/apiClient";
import { createProjectSchema } from "@rollentz/shared";
import { Modal } from "@/components/dashboard/Modal";
import { FormField } from "@/components/forms/FormField";
import { FormError } from "@/components/forms/FormError";
import { FloatingActionButton } from "@/components/dashboard/FloatingActionButton";

interface ProjectSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  _count: { environments: number; flags: number };
}

export default function DashboardHomePage() {
  const { user } = useCurrentUser();
  const router = useRouter();
  const [orgId, setOrgId] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    if (user && !orgId) setOrgId(user.memberships[0]?.organization.id ?? null);
  }, [user, orgId]);

  useEffect(() => {
    if (!orgId) return;
    setLoading(true);
    coreApi
      .get<ProjectSummary[]>(`/projects?organizationId=${orgId}`)
      .then(setProjects)
      .finally(() => setLoading(false));
  }, [orgId]);

  if (!user) return null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-text">Projects</h1>
          <p className="mt-1 text-sm text-text-muted">{user.memberships[0]?.organization.name}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 rounded-rlz bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground"
        >
          <Plus size={16} /> New project
        </button>
      </div>

      {loading ? (
        <div className="mt-10 text-sm text-text-muted">Loading projects…</div>
      ) : projects.length === 0 ? (
        <div className="mt-10 rounded-rlz border border-dashed border-border p-10 text-center">
          <FolderKanban className="mx-auto text-text-muted" size={28} />
          <p className="mt-3 text-sm text-text-muted">No projects yet — create your first one to get an API key.</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <button
              key={p.id}
              onClick={() => router.push(`/dashboard/projects/${p.id}/flags`)}
              className="rollentz-project-card flex flex-col items-start gap-2 rounded-rlz border border-border bg-surface p-5 text-left transition-colors hover:border-primary"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-rlz bg-surface-alt text-primary">
                <FolderKanban size={18} />
              </div>
              <span className="font-display font-semibold text-text">{p.name}</span>
              {p.description && <span className="text-sm text-text-muted">{p.description}</span>}
              <div className="mt-2 flex gap-4 text-xs text-text-muted">
                <span className="flex items-center gap-1"><Layers size={13} /> {p._count.environments} environments</span>
                <span className="flex items-center gap-1"><Flag size={13} /> {p._count.flags} flags</span>
              </div>
            </button>
          ))}
        </div>
      )}

      {showCreate && orgId && (
        <CreateProjectModal
          organizationId={orgId}
          onClose={() => setShowCreate(false)}
          onCreated={(project) => {
            setShowCreate(false);
            router.push(`/dashboard/projects/${project.id}/flags`);
          }}
        />
      )}

      <FloatingActionButton
        actions={[{ label: "New project", icon: <Plus size={15} />, onClick: () => setShowCreate(true) }]}
      />
    </div>
  );
}

function CreateProjectModal({
  organizationId,
  onClose,
  onCreated,
}: {
  organizationId: string;
  onClose: () => void;
  onCreated: (project: { id: string }) => void;
}) {
   console.log("creating project with org:", organizationId);
  const [form, setForm] = useState({ name: "", description: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = createProjectSchema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) errs[issue.path.join(".")] = issue.message;
      setFieldErrors(errs);
      return;
    }

    setLoading(true);
    try {
     
      const project = await coreApi.post<{ id: string }>("/projects", { organizationId, ...parsed.data });
      onCreated(project);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal title="New project" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FormError message={formError} />
        <FormField
          id="name"
          label="Project name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          error={fieldErrors.name}
        />
        <FormField
          id="description"
          label="Description (optional)"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          error={fieldErrors.description}
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-rlz bg-primary py-2.5 text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          {loading ? "Creating…" : "Create project"}
        </button>
      </form>
    </Modal>
  );
}
