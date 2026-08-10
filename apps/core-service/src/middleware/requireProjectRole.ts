import { Request, Response, NextFunction } from "express";
import { prisma } from "@rollentz/db";
import { AppError } from "./errorHandler";
import { hasMinRole } from "../lib/roles";
import type { OrgRoleValue } from "@rollentz/shared";

declare global {
  namespace Express {
    interface Request {
      project?: { id: string; organizationId: string };
      orgRole?: OrgRoleValue;
    }
  }
}

/**
 * Loads the project referenced by req.params.projectId, confirms the
 * authenticated user is a member of its organization with at least
 * `minimumRole`, and attaches req.project + req.orgRole for downstream
 * handlers/services (e.g. plan-limit checks need req.project.organizationId).
 */
export function requireProjectRole(minimumRole: OrgRoleValue) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new AppError("Not authenticated", 401, "NO_TOKEN");
      }

      const projectId = req.params.projectId;
      if (!projectId) {
        throw new AppError("Missing projectId in route", 400, "MISSING_PROJECT_ID");
      }

      const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: { id: true, organizationId: true },
      });

      if (!project) {
        throw new AppError("Project not found", 404, "PROJECT_NOT_FOUND");
      }

      const membership = await prisma.membership.findUnique({
        where: { userId_organizationId: { userId: req.user.sub, organizationId: project.organizationId } },
      });

      if (!membership || !hasMinRole(membership.role, minimumRole)) {
        throw new AppError("You don't have access to this project", 403, "FORBIDDEN");
      }

      req.project = project;
      req.orgRole = membership.role;
      next();
    } catch (err) {
      next(err);
    }
  };
}
