import type {
  ConfirmOcrScanRequest,
  ConfirmOcrScanResponse,
  ParseOcrResponse,
} from "../types/api";
import { apiPost } from "./api";

export const scanService = {
  parseOcr(rawOcrText: string, barcodeHint?: string) {
    return apiPost<ParseOcrResponse>("/scans/ocr/parse", {
      rawOcrText,
      barcodeHint: barcodeHint?.trim() || null,
    });
  },

  confirmOcr(payload: ConfirmOcrScanRequest) {
    return apiPost<ConfirmOcrScanResponse>("/scans/ocr/confirm", payload);
  },
};
