import { asyncHandler } from "../lib/asyncHandler";
import * as projectService from "../services/project.service";
import { prisma } from "@rollentz/db";
import { AppError } from "../middleware/errorHandler";

export const listMyProjects = asyncHandler(async (req, res) => {
  const organizationId = req.query.organizationId as string;
  if (!organizationId) throw new AppError("organizationId query param is required", 400, "MISSING_ORG_ID");

  const membership = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: req.user!.sub, organizationId } },
  });
  if (!membership) throw new AppError("You don't have access to this organization", 403, "FORBIDDEN");

  const projects = await projectService.listProjects(organizationId);
  res.json({ success: true, data: projects });
});

export const createProject = asyncHandler(async (req, res) => {
  console.log("HEADERS:", req.headers["content-type"]);
  console.log("BODY RECEIVED:", req.body);

  const organizationId = req.body.organizationId as string;
  if (!organizationId) throw new AppError("organizationId is required", 400, "MISSING_ORG_ID");

  const membership = await prisma.membership.findUnique({
    where: { userId_organizationId: { userId: req.user!.sub, organizationId } },
  });
  if (!membership || !["OWNER", "ADMIN"].includes(membership.role)) {
    throw new AppError("Only org owners/admins can create projects", 403, "FORBIDDEN");
  }

  const project = await projectService.createProject(organizationId, req.body);
  res.status(201).json({ success: true, data: project });
});

export const getProject = asyncHandler(async (req, res) => {
  const project = await projectService.getProject(req.params.projectId);
  res.json({ success: true, data: project });
});

export const deleteProject = asyncHandler(async (req, res) => {
  await projectService.deleteProject(req.params.projectId);
  res.json({ success: true, message: "Project deleted." });
});
