import { asyncHandler } from "../lib/asyncHandler";
import * as userService from "../services/user.service";

export const listUsers = asyncHandler(async (req, res) => {
  const result = await userService.listUsers({ ...(req.query as any) });
  res.json({ success: true, data: result });
});

export const getUser = asyncHandler(async (req, res) => {
  const user = await userService.getUser(req.params.userId);
  res.json({ success: true, data: user });
});

export const blockUser = asyncHandler(async (req, res) => {
  await userService.blockUser(req.params.userId, req.body.reason, req.admin!.id);
  res.json({ success: true, message: "User blocked." });
});

export const unblockUser = asyncHandler(async (req, res) => {
  await userService.unblockUser(req.params.userId, req.admin!.id);
  res.json({ success: true, message: "User unblocked." });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  await userService.updateUserRole(req.params.userId, req.body.platformRole, req.admin!.id);
  res.json({ success: true, message: "User role updated." });
});
