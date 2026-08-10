export interface AccessTokenPayload {
  sub: string; // userId
  email: string;
  platformRole: "USER" | "SUPPORT_ADMIN" | "PLATFORM_ADMIN";
  tokenVersion: number;
}

export interface ApiResponseError {
  success: false;
  message: string;
  errorCode: string;
  fieldErrors?: Record<string, string>;
}

export interface ApiResponseSuccess<T> {
  success: true;
  data: T;
  message?: string;
}

export type ApiResponse<T> = ApiResponseSuccess<T> | ApiResponseError;
