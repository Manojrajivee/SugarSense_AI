import type { FoodProductView } from "../types/api";
import { apiGet, apiPost } from "./api";

export interface CompareResponse {
  products: FoodProductView[];
  lowerTotalSugarProductId: string | null;
  lowerAddedSugarProductId: string | null;
  comparisonNote: string;
}

export interface AlternativeSuggestion {
  product: FoodProductView;
  reasonCode: string;
  explanation: string;
}

export interface DetectedIngredient {
  ingredient: string;
  explanationEn: string;
  explanationTa: string;
}

export interface DetectionResult {
  detectedCount: number;
  detectedIngredients: DetectedIngredient[];
  disclaimerEn: string;
  disclaimerTa: string;
}

export const intelligenceService = {
  compare(productIds: string[]) {
    return apiPost<CompareResponse>("/foods/compare", { productIds });
  },
  getAlternatives(productId: string) {
    return apiGet<AlternativeSuggestion[]>(
      `/foods/${encodeURIComponent(productId)}/alternatives`
    );
  },
  detectHiddenSugars(ingredients: string) {
    return apiPost<DetectionResult>("/foods/detect-hidden-sugars", {
      ingredients,
    });
  },
};
