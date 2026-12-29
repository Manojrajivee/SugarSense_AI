import type {
  AuthPayload,
  OtpDispatchPayload,
  UserSummary,
} from "../types/api";
import { apiGet, apiPost } from "./api";

export const authService = {
  register(email: string, password: string) {
    return apiPost<AuthPayload>("/auth/register", {
      email,
      password,
      clientPlatform: "WEB",
    });
  },

  login(email: string, password: string) {
    return apiPost<AuthPayload>("/auth/login", {
      email,
      password,
      clientPlatform: "WEB",
    });
  },

  requestOtp(phoneNumber: string) {
    return apiPost<OtpDispatchPayload>("/auth/otp/request", { phoneNumber });
  },

  verifyOtp(phoneNumber: string, code: string) {
    return apiPost<AuthPayload>("/auth/otp/verify", {
      phoneNumber,
      code,
      clientPlatform: "WEB",
    });
  },

  startGuest() {
    return apiPost<AuthPayload>("/auth/guest", { clientPlatform: "WEB" });
  },

  refresh() {
    return apiPost<AuthPayload>("/auth/refresh", {});
  },

  logout() {
    return apiPost<null>("/auth/logout", {});
  },

  me() {
    return apiGet<UserSummary>("/auth/me");
  },
};
