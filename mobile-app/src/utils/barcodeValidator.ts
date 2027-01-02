export type SupportedBarcodeFormat = "EAN_13" | "EAN_8" | "UPC_A" | "UPC_E";

export interface BarcodeValidationResult {
  valid: boolean;
  barcode: string;
  format: SupportedBarcodeFormat | "UNSUPPORTED";
  reason: string | null;
}

export type ScanState =
  | "IDLE"
  | "SCANNING"
  | "DETECTED"
  | "VALID"
  | "UNCERTAIN"
  | "INVALID";

export interface StabilityUpdate {
  state: ScanState;
  barcode: string | null;
  format: SupportedBarcodeFormat | "UNSUPPORTED" | null;
  matchCount: number;
  requiredMatches: number;
  statusMessage: string;
  guidance: string | null;
  conflictingBarcodes: string[];
}

export const STATUS_MESSAGES: Record<Exclude<ScanState, "IDLE">, string> = {
  SCANNING: "Searching for barcode...",
  DETECTED: "Barcode detected. Checking accuracy...",
  VALID: "Barcode format and checksum verified.",
  UNCERTAIN: "Barcode reading is uncertain. Please scan again.",
  INVALID: "Invalid barcode. Check the product barcode and retry.",
};

export function isValidGs1Mod10(digits: string): boolean {
  if (!/^\d+$/.test(digits) || digits.length < 2) return false;
  const checkDigit = Number(digits[digits.length - 1]);
  let sum = 0;
  let weight = 3;
  for (let i = digits.length - 2; i >= 0; i--) {
    sum += Number(digits[i]) * weight;
    weight = weight === 3 ? 1 : 3;
  }
  return (10 - (sum % 10)) % 10 === checkDigit;
}

export function expandUpceToUpca(upce: string): string | null {
  if (!/^[01]\d{7}$/.test(upce)) return null;
  const [ns, d1, d2, d3, d4, d5, d6, check] = upce.split("");
  let body = "";
  if (d6 === "0" || d6 === "1" || d6 === "2") {
    body = `${d1}${d2}${d6}0000${d3}${d4}${d5}`;
  } else if (d6 === "3") {
    body = `${d1}${d2}${d3}00000${d4}${d5}`;
  } else if (d6 === "4") {
    body = `${d1}${d2}${d3}${d4}00000${d5}`;
  } else {
    body = `${d1}${d2}${d3}${d4}${d5}0000${d6}`;
  }
  return `${ns}${body}${check}`;
}

export function normalizeFormatName(
  rawFormat?: string | null
): SupportedBarcodeFormat | "UNSUPPORTED" | null {
  if (!rawFormat) return null;
  const cleaned = rawFormat.trim().toUpperCase().replace(/-/g, "_");
  if (cleaned === "EAN_13" || cleaned === "EAN13") return "EAN_13";
  if (cleaned === "EAN_8" || cleaned === "EAN8") return "EAN_8";
  if (cleaned === "UPC_A" || cleaned === "UPCA") return "UPC_A";
  if (cleaned === "UPC_E" || cleaned === "UPCE") return "UPC_E";
  return "UNSUPPORTED";
}

export function validateBarcode(
  rawBarcode: string,
  rawFormat?: string | null
): BarcodeValidationResult {
  const cleaned = (rawBarcode ?? "").trim().replace(/\s+/g, "");
  if (!cleaned || !/^\d+$/.test(cleaned)) {
    return {
      valid: false,
      barcode: cleaned,
      format: "UNSUPPORTED",
      reason: "Retail food barcodes contain digits only.",
    };
  }
  const fmt = normalizeFormatName(rawFormat);
  if (fmt === "UNSUPPORTED") {
    return {
      valid: false,
      barcode: cleaned,
      format: "UNSUPPORTED",
      reason: `Unsupported barcode format (${rawFormat}).`,
    };
  }
  if (fmt === "EAN_13" || (!fmt && cleaned.length === 13)) {
    if (cleaned.length !== 13) return { valid: false, barcode: cleaned, format: "EAN_13", reason: "EAN-13 must have 13 digits." };
    return isValidGs1Mod10(cleaned)
      ? { valid: true, barcode: cleaned, format: "EAN_13", reason: null }
      : { valid: false, barcode: cleaned, format: "EAN_13", reason: "Invalid EAN-13 checksum." };
  }
  if (fmt === "UPC_A" || (!fmt && cleaned.length === 12)) {
    if (cleaned.length !== 12) return { valid: false, barcode: cleaned, format: "UPC_A", reason: "UPC-A must have 12 digits." };
    return isValidGs1Mod10(cleaned)
      ? { valid: true, barcode: cleaned, format: "UPC_A", reason: null }
      : { valid: false, barcode: cleaned, format: "UPC_A", reason: "Invalid UPC-A checksum." };
  }
  if (fmt === "EAN_8") {
    if (cleaned.length !== 8) return { valid: false, barcode: cleaned, format: "EAN_8", reason: "EAN-8 must have 8 digits." };
    return isValidGs1Mod10(cleaned)
      ? { valid: true, barcode: cleaned, format: "EAN_8", reason: null }
      : { valid: false, barcode: cleaned, format: "EAN_8", reason: "Invalid EAN-8 checksum." };
  }
  if (fmt === "UPC_E") {
    if (cleaned.length !== 8 || (cleaned[0] !== "0" && cleaned[0] !== "1")) {
      return { valid: false, barcode: cleaned, format: "UPC_E", reason: "UPC-E must have 8 digits starting with 0 or 1." };
    }
    const exp = expandUpceToUpca(cleaned);
    return exp && isValidGs1Mod10(exp)
      ? { valid: true, barcode: cleaned, format: "UPC_E", reason: null }
      : { valid: false, barcode: cleaned, format: "UPC_E", reason: "Invalid UPC-E checksum." };
  }
  if (cleaned.length === 8) {
    if (isValidGs1Mod10(cleaned)) return { valid: true, barcode: cleaned, format: "EAN_8", reason: null };
    const exp = expandUpceToUpca(cleaned);
    if (exp && isValidGs1Mod10(exp)) return { valid: true, barcode: cleaned, format: "UPC_E", reason: null };
    return { valid: false, barcode: cleaned, format: "EAN_8", reason: "Invalid EAN-8 / UPC-E checksum." };
  }
  return {
    valid: false,
    barcode: cleaned,
    format: "UNSUPPORTED",
    reason: `Incomplete or unsupported barcode length (${cleaned.length} digits).`,
  };
}

interface ReadingEntry {
  barcode: string;
  format: SupportedBarcodeFormat;
  timestampMs: number;
}

export class BarcodeStabilityTracker {
  private readonly requiredMatches: number;
  private readonly ean8RequiredMatches: number;
  private readonly windowMs: number;
  private readonly minFrameGapMs: number;
  private readings: ReadingEntry[] = [];
  private lastTs = -Infinity;

  constructor(config?: {
    requiredMatches?: number;
    ean8RequiredMatches?: number;
    windowMs?: number;
    minFrameGapMs?: number;
  }) {
    this.requiredMatches = config?.requiredMatches ?? 3;
    this.ean8RequiredMatches = config?.ean8RequiredMatches ?? 4;
    this.windowMs = config?.windowMs ?? 2500;
    this.minFrameGapMs = config?.minFrameGapMs ?? 150;
  }

  reset() {
    this.readings = [];
    this.lastTs = -Infinity;
  }

  recordReading(
    rawBarcode: string,
    rawFormat: string | null | undefined,
    timestampMs: number
  ): StabilityUpdate {
    const v = validateBarcode(rawBarcode, rawFormat);
    if (!v.valid || v.format === "UNSUPPORTED") {
      return {
        state: "INVALID",
        barcode: v.barcode || null,
        format: v.format,
        matchCount: 0,
        requiredMatches: this.requiredMatches,
        statusMessage: STATUS_MESSAGES.INVALID,
        guidance: v.reason ?? "Keep the barcode inside the scanning frame.",
        conflictingBarcodes: [],
      };
    }

    if (timestampMs - this.lastTs < this.minFrameGapMs) {
      const req = v.format === "EAN_8" ? this.ean8RequiredMatches : this.requiredMatches;
      const count = this.readings.filter((r) => r.barcode === v.barcode).length;
      return {
        state: count >= req ? "VALID" : "DETECTED",
        barcode: v.barcode,
        format: v.format,
        matchCount: count,
        requiredMatches: req,
        statusMessage: count >= req ? STATUS_MESSAGES.VALID : STATUS_MESSAGES.DETECTED,
        guidance: "Hold the camera steady.",
        conflictingBarcodes: [],
      };
    }

    this.lastTs = timestampMs;
    this.readings = this.readings.filter((r) => timestampMs - r.timestampMs <= this.windowMs);
    this.readings.push({ barcode: v.barcode, format: v.format, timestampMs });

    const unique = Array.from(new Set(this.readings.map((r) => r.barcode)));
    if (unique.length > 1) {
      return {
        state: "UNCERTAIN",
        barcode: null,
        format: null,
        matchCount: 0,
        requiredMatches: this.requiredMatches,
        statusMessage: STATUS_MESSAGES.UNCERTAIN,
        guidance: "Multiple barcodes detected. Isolate one product barcode inside the frame.",
        conflictingBarcodes: unique,
      };
    }

    const req = v.format === "EAN_8" ? this.ean8RequiredMatches : this.requiredMatches;
    const count = this.readings.length;
    if (count >= req) {
      return {
        state: "VALID",
        barcode: v.barcode,
        format: v.format,
        matchCount: count,
        requiredMatches: req,
        statusMessage: STATUS_MESSAGES.VALID,
        guidance: null,
        conflictingBarcodes: [],
      };
    }

    return {
      state: "DETECTED",
      barcode: v.barcode,
      format: v.format,
      matchCount: count,
      requiredMatches: req,
      statusMessage: STATUS_MESSAGES.DETECTED,
      guidance: "Hold the camera steady.",
      conflictingBarcodes: [],
    };
  }
}
