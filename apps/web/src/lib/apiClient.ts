import type { ApiResponse } from "@rollentz/shared";

type Service = "auth" | "admin" | "core";

export class ApiError extends Error {
  errorCode: string;
  fieldErrors?: Record<string, string>;
  status: number;

  constructor(message: string, errorCode: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.errorCode = errorCode;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

/**
 * All requests go through /api/{service}/* — proxied by next.config.ts's
 * rewrites() to the actual backend service. credentials: "include" is
 * required so the httpOnly session cookies set by auth-service ride along.
 */
export async function apiRequest<T>(service: Service, path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options;

  const res = await fetch(`/api/${service}${path}`, {
    ...rest,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const json = (await res.json().catch(() => null)) as ApiResponse<T> | null;

  if (!res.ok || !json || !json.success) {
    const message = (json && !json.success && json.message) || "Something went wrong. Please try again.";
    const errorCode = (json && !json.success && json.errorCode) || "UNKNOWN_ERROR";
    const fieldErrors = json && !json.success ? json.fieldErrors : undefined;
    throw new ApiError(message, errorCode, res.status, fieldErrors);
  }

  return json.data;
}

export const authApi = {
  get: <T>(path: string) => apiRequest<T>("auth", path),
  post: <T>(path: string, body?: unknown) => apiRequest<T>("auth", path, { method: "POST", body }),
  patch: <T>(path: string, body?: unknown) => apiRequest<T>("auth", path, { method: "PATCH", body }),
  delete: <T>(path: string) => apiRequest<T>("auth", path, { method: "DELETE" }),
};

export const coreApi = {
  get: <T>(path: string) => apiRequest<T>("core", path),
  post: <T>(path: string, body?: unknown) => apiRequest<T>("core", path, { method: "POST", body }),
  patch: <T>(path: string, body?: unknown) => apiRequest<T>("core", path, { method: "PATCH", body }),
  delete: <T>(path: string) => apiRequest<T>("core", path, { method: "DELETE" }),
};

export const adminApi = {
  get: <T>(path: string) => apiRequest<T>("admin", path),
  post: <T>(path: string, body?: unknown) => apiRequest<T>("admin", path, { method: "POST", body }),
  patch: <T>(path: string, body?: unknown) => apiRequest<T>("admin", path, { method: "PATCH", body }),
  delete: <T>(path: string) => apiRequest<T>("admin", path, { method: "DELETE" }),
};
