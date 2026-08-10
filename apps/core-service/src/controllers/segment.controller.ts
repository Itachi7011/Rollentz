import { asyncHandler } from "../lib/asyncHandler";
import * as segmentService from "../services/segment.service";

export const listSegments = asyncHandler(async (req, res) => {
  const segments = await segmentService.listSegments(req.params.projectId);
  res.json({ success: true, data: segments });
});

export const createSegment = asyncHandler(async (req, res) => {
  const segment = await segmentService.createSegment(req.params.projectId, req.body);
  res.status(201).json({ success: true, data: segment });
});

export const updateSegment = asyncHandler(async (req, res) => {
  const segment = await segmentService.updateSegment(req.params.segmentId, req.body);
  res.json({ success: true, data: segment });
});

export const deleteSegment = asyncHandler(async (req, res) => {
  await segmentService.deleteSegment(req.params.segmentId);
  res.json({ success: true, message: "Segment deleted." });
});
