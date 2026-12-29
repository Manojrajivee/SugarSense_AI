import type {
  DailySummaryView,
  FoodLogView,
  GoalView,
  WeeklyReportResponse,
} from "../types/api";
import { apiGet, apiPost, apiPut, apiRequest } from "./api";

export const trackingService = {
  logFood(payload: {
    clientLogId: string;
    productId: string;
    consumedQuantity: number;
    mealType?: string;
  }) {
    return apiPost<FoodLogView>("/food-logs", payload);
  },

  getLogs(date?: string) {
    const query = date ? `?date=${encodeURIComponent(date)}` : "";
    return apiGet<FoodLogView[]>(`/food-logs${query}`);
  },

  getSummary(date?: string) {
    const query = date ? `?date=${encodeURIComponent(date)}` : "";
    return apiGet<DailySummaryView>(`/food-logs/summary${query}`);
  },

  deleteLog(id: string) {
    return apiRequest<null>(`/food-logs/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  getGoals() {
    return apiGet<GoalView[]>("/goals");
  },

  upsertGoal(payload: { goalType: string; targetValue: number; unit: string }) {
    return apiPut<GoalView>("/goals", payload);
  },

  getWeeklyReport() {
    return apiGet<WeeklyReportResponse>("/reports/weekly");
  },
};
