import { Request, Response, NextFunction } from "express";
import { env } from "../config/env";

export class AppError extends Error {
  statusCode: number;
  errorCode: string;

  constructor(message: string, statusCode = 400, errorCode = "APP_ERROR") {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    errorCode: "NOT_FOUND",
  });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errorCode: err.errorCode,
    });
  }

  console.error("[admin-service] Unhandled error:", err);

  res.status(500).json({
    success: false,
    message: "Something went wrong. Please try again.",
    errorCode: "INTERNAL_ERROR",
    ...(env.NODE_ENV === "development" && { details: err?.message }),
  });
}
