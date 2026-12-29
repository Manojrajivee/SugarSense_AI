import type {
  MeProfileResponse,
  PreferencesView,
  UpsertProfileInput,
} from "../types/api";
import { apiGet, apiPatch, apiPut } from "./api";

export const profileService = {
  getMe() {
    return apiGet<MeProfileResponse>("/profiles/me");
  },

  upsertMe(input: UpsertProfileInput) {
    return apiPut<MeProfileResponse>("/profiles/me", input);
  },

  updatePreferences(input: Partial<PreferencesView>) {
    return apiPatch<PreferencesView>("/profiles/me/preferences", input);
  },
};
