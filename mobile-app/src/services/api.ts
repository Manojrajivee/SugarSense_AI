import * as SecureStore from "expo-secure-store";

const REFRESH_TOKEN_KEY = "sugarsense.refresh_token";
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://10.0.2.2:8080/api/v1";

let accessToken: string | null = null;

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  meta: Record<string, unknown>;
  error: { code: string; message: string } | null;
}

export interface MobileUser {
  id: string;
  email: string | null;
  phoneNumber: string | null;
  accountStatus: string;
  isGuest: boolean;
}

export interface MobileAuthPayload {
  accessToken: string;
  expiresInSeconds: number;
  refreshToken: string | null;
  user: MobileUser;
}

export interface MobileDailySummary {
  localDate: string;
  timezone: string;
  totalSugarG: number;
  addedSugarG: number;
  freeSugarG: number;
  guidelineMaxG: number | null;
  unknownSugarItems: number;
  loggedItemsCount: number;
  guidelineSource: string | null;
  guidelineVersion: string | null;
}

export function setMobileAccessToken(token: string | null) {
  accessToken = token;
}

export async function saveRefreshToken(token: string | null) {
  if (token) {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token);
  } else {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  }
}

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function mobileRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Client-Platform": "ANDROID",
    ...(init.headers as Record<string, string> | undefined),
  };

  if (init.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });
  const payload = (await response.json()) as ApiResponse<T>;
  if (!response.ok || !payload.success) {
    throw new Error(payload.error?.message ?? `Request failed (${response.status})`);
  }
  return payload;
}

export const mobileAuthApi = {
  login(email: string, password: string) {
    return mobileRequest<MobileAuthPayload>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, clientPlatform: "ANDROID" }),
    });
  },
  guest() {
    return mobileRequest<MobileAuthPayload>("/auth/guest", {
      method: "POST",
      body: JSON.stringify({ clientPlatform: "ANDROID" }),
    });
  },
  refresh(refreshToken: string) {
    return mobileRequest<MobileAuthPayload>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
  },
  logout(refreshToken: string | null) {
    return mobileRequest<null>("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
  },
  getSummary() {
    return mobileRequest<MobileDailySummary>("/food-logs/summary");
  },
  lookupBarcode(barcode: string) {
    return mobileRequest<{
      resolutionStatus: string;
      message: string;
      autoLogged: boolean;
      product: {
        id: string;
        productName: string;
        verificationStatus: string;
        nutrition: {
          totalSugarG: number | null;
          addedSugarG: number | null;
          freeSugarG: number | null;
        } | null;
      } | null;
    }>(`/foods/barcode/${encodeURIComponent(barcode.trim())}`);
  },
};
