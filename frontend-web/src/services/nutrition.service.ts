import type { CalculatedNutritionResult } from "../types/api";
import { apiPost } from "./api";

export const nutritionService = {
  calculate(payload: {
    productId: string;
    consumedQuantity?: number;
    servingCount?: number;
  }) {
    return apiPost<CalculatedNutritionResult>("/nutrition/calculate", payload);
  },
};
