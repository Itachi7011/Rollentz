import { asyncHandler } from "../lib/asyncHandler";
import * as orgService from "../services/organization.service";

export const listOrganizations = asyncHandler(async (req, res) => {
  const result = await orgService.listOrganizations(req.query as any);
  res.json({ success: true, data: result });
});

export const getOrganization = asyncHandler(async (req, res) => {
  const organization = await orgService.getOrganization(req.params.organizationId);
  res.json({ success: true, data: organization });
});

export const updateOrganizationPlan = asyncHandler(async (req, res) => {
  await orgService.updateOrganizationPlan(req.params.organizationId, req.body.planTier, req.admin!.id);
  res.json({ success: true, message: "Organization plan updated." });
});
