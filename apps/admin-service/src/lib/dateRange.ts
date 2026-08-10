import { AppError } from "../middleware/errorHandler";

export type BucketUnit = "hour" | "day" | "month";

export interface ResolvedRange {
  from: Date;
  to: Date;
  bucket: BucketUnit;
}

export function resolveRange(range: string, from?: Date, to?: Date): ResolvedRange {
  const now = new Date();

  switch (range) {
    case "today": {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      return { from: start, to: now, bucket: "hour" };
    }
    case "week": {
      const start = new Date(now);
      start.setDate(start.getDate() - 7);
      return { from: start, to: now, bucket: "day" };
    }
    case "month": {
      const start = new Date(now);
      start.setMonth(start.getMonth() - 1);
      return { from: start, to: now, bucket: "day" };
    }
    case "year": {
      const start = new Date(now);
      start.setFullYear(start.getFullYear() - 1);
      return { from: start, to: now, bucket: "month" };
    }
    case "custom": {
      if (!from || !to) {
        throw new AppError("Custom range requires both 'from' and 'to' dates", 400, "MISSING_RANGE_BOUNDS");
      }
      if (from > to) {
        throw new AppError("'from' must be before 'to'", 400, "INVALID_RANGE");
      }
      const spanDays = (to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24);
      const bucket: BucketUnit = spanDays <= 2 ? "hour" : spanDays <= 120 ? "day" : "month";
      return { from, to, bucket };
    }
    default:
      throw new AppError("Invalid range", 400, "INVALID_RANGE");
  }
}
