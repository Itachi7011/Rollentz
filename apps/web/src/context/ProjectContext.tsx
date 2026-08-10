"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { coreApi } from "@/lib/apiClient";

export interface Environment {
  id: string;
  name: string;
  key: string;
  type: string;
}

export interface ProjectDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  organizationId: string;
  environments: Environment[];
}

interface ProjectContextValue {
  project: ProjectDetail | null;
  loading: boolean;
  environments: Environment[];
  selectedEnvironmentId: string | null;
  setSelectedEnvironmentId: (id: string) => void;
  refresh: () => void;
}

const ProjectContext = createContext<ProjectContextValue | undefined>(undefined);

export function useProjectContext() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error("useProjectContext must be used within a ProjectProvider");
  return ctx;
}

export function ProjectProvider({ projectId, children }: { projectId: string; children: React.ReactNode }) {
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedEnvironmentId, setSelectedEnvironmentId] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    coreApi
      .get<ProjectDetail>(`/projects/${projectId}`)
      .then((data) => {
        if (cancelled) return;
        setProject(data);
        setSelectedEnvironmentId((current) => current ?? data.environments[0]?.id ?? null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [projectId, version]);

  return (
    <ProjectContext.Provider
      value={{
        project,
        loading,
        environments: project?.environments ?? [],
        selectedEnvironmentId,
        setSelectedEnvironmentId,
        refresh: () => setVersion((v) => v + 1),
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}
