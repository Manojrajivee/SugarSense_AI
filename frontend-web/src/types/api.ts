export interface ApiError {
  code: string;
  message: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  meta: Record<string, unknown>;
  error: ApiError | null;
}

export interface SystemHealth {
  service: string;
  status: string;
  version: string;
  stage: string;
}

export interface UserSummary {
  id: string;
  email: string | null;
  phoneNumber: string | null;
  accountStatus: "ACTIVE" | "GUEST" | "SUSPENDED" | "DELETED";
  isGuest: boolean;
}

export interface AuthPayload {
  accessToken: string;
  expiresInSeconds: number;
  refreshToken: string | null;
  user: UserSummary;
}

export interface OtpDispatchPayload {
  destination: string;
  expiresInSeconds: number;
  deliveryChannel: string;
}

export type SupportedLanguage = "en" | "ta";
export type ThemeMode = "light" | "dark";
