import { apiGet, apiPost, apiPut } from "./api";

export interface GymProfileView {
  profileId: string;
  fitnessGoal: string;
  targetCalories: number | null;
  targetProteinG: number | null;
  targetCarbsG: number | null;
  targetFatG: number | null;
  targetSugarG: number | null;
  enabled: boolean;
}

export interface MacroSummaryView {
  localDate: string;
  timezone: string;
  totalCalories: number;
  proteinG: number;
  carbohydratesG: number;
  fatG: number;
  totalSugarG: number;
  addedSugarG: number;
  freeSugarG: number;
  unknownMacroItems: number;
  loggedItemsCount: number;
}

export interface FamilyGroupView {
  id: string;
  groupName: string;
  ownerUserId: string;
  members: {
    id: string;
    profileId: string;
    fullName: string;
    relationshipRole: string;
    permissionLevel: string;
    status: string;
  }[];
}

export interface ExplanationResponse {
  localDate: string;
  language: string;
  engineMode: string;
  containsUnknownValues: boolean;
  guidelineSource: string | null;
  guidelineVersion: string | null;
  explanation: string;
}

export const advancedService = {
  getGymProfile() {
    return apiGet<GymProfileView>("/gym/profile");
  },
  saveGymProfile(payload: Omit<GymProfileView, "profileId">) {
    return apiPut<GymProfileView>("/gym/profile", payload);
  },
  getDailyMacros(date?: string) {
    const query = date ? `?date=${encodeURIComponent(date)}` : "";
    return apiGet<MacroSummaryView>(`/gym/macros${query}`);
  },
  listFamilyGroups() {
    return apiGet<FamilyGroupView[]>("/family/groups");
  },
  createFamilyGroup(groupName: string) {
    return apiPost<FamilyGroupView>("/family/groups", { groupName });
  },
  explainDaily(lang: "en" | "ta", date?: string) {
    const params = new URLSearchParams({ lang });
    if (date) params.set("date", date);
    return apiGet<ExplanationResponse>(`/explanations/daily?${params.toString()}`);
  },
};
