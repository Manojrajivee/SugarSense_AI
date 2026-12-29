import type { ApiResponse, SystemHealth } from "../types/api";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "/api/v1";

let accessTokenMemory: string | null = null;

export function setAccessToken(token: string | null) {
  accessTokenMemory = token;
}

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export class ApiRequestError extends Error {
  public readonly code: string;
  public readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function parseEnvelope<T>(response: Response): Promise<ApiResponse<T>> {
  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiRequestError(
      "NETWORK_PARSE_ERROR",
      `Request failed with status ${response.status}`,
      response.status
    );
  }

  if (!response.ok || !payload.success) {
    throw new ApiRequestError(
      payload.error?.code ?? "REQUEST_FAILED",
      payload.error?.message ?? `Request failed with status ${response.status}`,
      response.status
    );
  }

  return payload;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {}
): Promise<ApiResponse<T>> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  headers.set("X-Client-Platform", "WEB");
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (accessTokenMemory) {
    headers.set("Authorization", `Bearer ${accessTokenMemory}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });

  return parseEnvelope<T>(response);
}

export function apiGet<T>(path: string): Promise<ApiResponse<T>> {
  return apiRequest<T>(path, { method: "GET" });
}

export function apiPost<T>(
  path: string,
  body?: unknown
): Promise<ApiResponse<T>> {
  return apiRequest<T>(path, {
    method: "POST",
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

export function apiPut<T>(
  path: string,
  body: unknown
): Promise<ApiResponse<T>> {
  return apiRequest<T>(path, {
    method: "PUT",
    body: JSON.stringify(body),
  });
}

export function apiPatch<T>(
  path: string,
  body: unknown
): Promise<ApiResponse<T>> {
  return apiRequest<T>(path, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function fetchSystemHealth(): Promise<ApiResponse<SystemHealth>> {
  return apiGet<SystemHealth>("/system/health");
}
