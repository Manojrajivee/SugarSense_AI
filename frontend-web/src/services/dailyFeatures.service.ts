import type { FoodProductView } from "../types/api";
import { apiGet, apiPost, apiPut, apiRequest } from "./api";

export interface ReminderView {
  id: string;
  reminderType:
    | "DAILY_LOGGING"
    | "CHECK_LABELS"
    | "DAILY_REVIEW"
    | "WEEKLY_REPORT"
    | "PERSONAL_GOAL";
  enabled: boolean;
  reminderTime: string;
  timezone: string;
}

export interface HabitStreaksView {
  dailyLoggingStreak: number;
  labelCheckStreak: number;
  activeDaysLast14: number;
  encouragement: string;
}

export const dailyFeaturesService = {
  listFavourites() {
    return apiGet<FoodProductView[]>("/favourites");
  },
  addFavourite(productId: string) {
    return apiPost<{ productId: string; saved: boolean }>(
      `/favourites/${encodeURIComponent(productId)}`,
      {}
    );
  },
  removeFavourite(productId: string) {
    return apiRequest<{ productId: string; saved: boolean }>(
      `/favourites/${encodeURIComponent(productId)}`,
      { method: "DELETE" }
    );
  },
  listReminders() {
    return apiGet<ReminderView[]>("/reminders");
  },
  saveReminder(payload: {
    reminderType: ReminderView["reminderType"];
    enabled: boolean;
    reminderTime: string;
  }) {
    return apiPut<ReminderView>("/reminders", payload);
  },
  getStreaks() {
    return apiGet<HabitStreaksView>("/habits/streaks");
  },
};
