import { asyncHandler } from "../lib/asyncHandler";
import * as auditLogService from "../services/auditLog.service";

export const listAuditLogs = asyncHandler(async (req, res) => {
  const result = await auditLogService.listAuditLogs(req.query as any);
  res.json({ success: true, data: result });
});
