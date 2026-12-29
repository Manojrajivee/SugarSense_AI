import type { BarcodeLookupResponse, FoodProductView } from "../types/api";
import { apiGet } from "./api";

export const foodService = {
  lookupBarcode(barcode: string) {
    return apiGet<BarcodeLookupResponse>(
      `/foods/barcode/${encodeURIComponent(barcode.trim())}`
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
