"use client";

import Link from "next/link";
import { usePathname, useParams } from "next/navigation";
import { Flag, Users, FlaskConical, Settings } from "lucide-react";
import { ProjectProvider, useProjectContext } from "@/context/ProjectContext";

const TABS = [
  { label: "Flags", href: "flags", icon: Flag },
  { label: "Segments", href: "segments", icon: Users },
  { label: "Experiments", href: "experiments", icon: FlaskConical },
  { label: "Settings", href: "settings", icon: Settings },
];

function ProjectHeader({ projectId }: { projectId: string }) {
  const pathname = usePathname();
  const { project, environments, selectedEnvironmentId, setSelectedEnvironmentId } = useProjectContext();

  return (
    <div className="border-b border-border bg-surface px-6 pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-xl font-semibold text-text">{project?.name ?? "Loading…"}</h1>

        {environments.length > 0 && (
          <select
            value={selectedEnvironmentId ?? ""}
            onChange={(e) => setSelectedEnvironmentId(e.target.value)}
            className="rollentz-env-select rounded-[8px] border border-border bg-bg px-3 py-1.5 text-sm text-text"
            aria-label="Environment"
          >
            {environments.map((env) => (
              <option key={env.id} value={env.id}>
                {env.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <nav className="mt-5 flex gap-1" aria-label="Project sections">
        {TABS.map((tab) => {
          const href = `/dashboard/projects/${projectId}/${tab.href}`;
          const active = pathname.startsWith(href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={href}
              className={`flex items-center gap-1.5 rounded-t-[8px] border-b-2 px-3 py-2.5 text-sm transition-colors ${
                active ? "border-primary text-text" : "border-transparent text-text-muted hover:text-text"
              }`}
            >
              <Icon size={15} /> {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export default function ProjectLayout({ children }: { children: React.ReactNode }) {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;

  return (
    <ProjectProvider projectId={projectId}>
      <ProjectHeader projectId={projectId} />
      <div className="px-6 py-8">{children}</div>
    </ProjectProvider>
  );
}
