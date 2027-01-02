import type {
  BarcodeLookupResponse,
  FoodProductView,
  PortionCalculationRequest,
  PortionCalculationResponse,
} from "../types/api";
import { apiGet, apiPost } from "./api";

export const foodService = {
  lookupBarcode(barcode: string) {
    return apiGet<BarcodeLookupResponse>(
      `/foods/barcode/${encodeURIComponent(barcode.trim())}`
    );
  },

  lookupBarcodePost(barcode: string) {
    return apiPost<BarcodeLookupResponse>("/foods/barcode/lookup", {
      barcode: barcode.trim(),
    });
  },

  calculatePortion(productId: string, body: PortionCalculationRequest) {
    return apiPost<PortionCalculationResponse>(
      `/foods/${encodeURIComponent(productId)}/portion-calculation`,
      body
    );
  },

  search(query: string) {
    return apiGet<FoodProductView[]>(
      `/foods?q=${encodeURIComponent(query.trim())}`
    );
  },

  getById(id: string) {
    return apiGet<FoodProductView>(`/foods/${encodeURIComponent(id)}`);
  },
};
