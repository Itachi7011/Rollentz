import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";

type Target = "body" | "query" | "params";

export function validate(schema: ZodSchema, target: Target = "body") {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[target]);

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = issue.path.join(".") || "root";
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }

      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errorCode: "VALIDATION_ERROR",
        fieldErrors,
      });
    }

    // Replace with the parsed (and coerced/trimmed/lowercased) data.
    (req as any)[target] = result.data;
    next();
  };
}
