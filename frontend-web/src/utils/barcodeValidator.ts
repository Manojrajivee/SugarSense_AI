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

export interface FrameQualityResult {
  acceptable: boolean;
  sharpness: number;
  brightness: number;
  issue: "OK" | "BLURRY" | "TOO_DARK" | "TOO_BRIGHT";
  guidance: string | null;
  signature: string;
}

export type LookupErrorKind =
  | "INVALID_BARCODE"
  | "NOT_FOUND"
  | "EXTERNAL_ERROR"
  | "NETWORK_ERROR"
  | "SERVER_ERROR";

export const STATUS_MESSAGES: Record<Exclude<ScanState, "IDLE">, string> = {
  SCANNING: "Searching for barcode...",
  DETECTED: "Barcode detected. Checking accuracy...",
  VALID: "Barcode format and checksum verified.",
  UNCERTAIN: "Multiple barcodes detected. Keep only the intended barcode inside the frame.",
  INVALID: "Invalid barcode. Check the product barcode and retry.",
};

export interface NormalizedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  centerX: number;
  centerY: number;
  width: number;
  height: number;
}

export interface RawBarcodeCandidate {
  barcode: string;
  format: string | null | undefined;
  boundingBox: BoundingBox;
}

export type RoiPlacement = "FULLY_INSIDE" | "CENTER_INSIDE" | "OUTSIDE";

export interface EvaluatedCandidate {
  barcode: string;
  format: SupportedBarcodeFormat | "UNSUPPORTED";
  checksumValid: boolean;
  boundingBox: BoundingBox;
  roiPlacement: RoiPlacement;
  selected: boolean;
  rejectionReason: string | null;
}

export interface CandidateSelectionResult {
  status: "SELECTED" | "MULTIPLE_IN_ROI" | "NO_CANDIDATE_IN_ROI" | "INVALID_ONLY";
  selected: EvaluatedCandidate | null;
  evaluated: EvaluatedCandidate[];
  message: string | null;
}

export interface VideoCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  visibleOffsetX: number;
  visibleOffsetY: number;
  visibleWidth: number;
  visibleHeight: number;
}

/**
 * Maps a normalized overlay rectangle [0..1] onto exact source video pixel coordinates
 * accounting for CSS `object-cover` cropping and optional horizontal mirroring.
 */
export function computeVisibleRoiInVideo(
  videoWidth: number,
  videoHeight: number,
  containerWidth: number,
  containerHeight: number,
  roiOverlay: NormalizedRect,
  mirrored = false
): VideoCropRect {
  if (videoWidth <= 0 || videoHeight <= 0 || containerWidth <= 0 || containerHeight <= 0) {
    return {
      sx: 0,
      sy: 0,
      sw: videoWidth,
      sh: videoHeight,
      visibleOffsetX: 0,
      visibleOffsetY: 0,
      visibleWidth: videoWidth,
      visibleHeight: videoHeight,
    };
  }

  const scale = Math.max(containerWidth / videoWidth, containerHeight / videoHeight);
  const visibleWidth = containerWidth / scale;
  const visibleHeight = containerHeight / scale;
  const visibleOffsetX = (videoWidth - visibleWidth) / 2;
  const visibleOffsetY = (videoHeight - visibleHeight) / 2;

  let sx = visibleOffsetX + roiOverlay.x * visibleWidth;
  const sy = visibleOffsetY + roiOverlay.y * visibleHeight;
  const sw = roiOverlay.width * visibleWidth;
  const sh = roiOverlay.height * visibleHeight;

  if (mirrored) {
    sx = videoWidth - (sx + sw);
  }

  return {
    sx: Math.max(0, sx),
    sy: Math.max(0, sy),
    sw: Math.min(videoWidth, sw),
    sh: Math.min(videoHeight, sh),
    visibleOffsetX,
    visibleOffsetY,
    visibleWidth,
    visibleHeight,
  };
}

/**
 * Converts decoder pixel result points inside a cropped canvas into a normalized
 * bounding box in the overlay [0..1] coordinate system.
 */
export function mapPointsToOverlayBox(
  points: { x: number; y: number }[],
  cropRect: VideoCropRect,
  canvasWidth: number,
  canvasHeight: number,
  videoWidth: number,
  mirrored = false
): BoundingBox {
  if (points.length === 0 || canvasWidth <= 0 || canvasHeight <= 0 || cropRect.visibleWidth <= 0 || cropRect.visibleHeight <= 0) {
    return {
      minX: 0.5,
      minY: 0.5,
      maxX: 0.5,
      maxY: 0.5,
      centerX: 0.5,
      centerY: 0.5,
      width: 0,
      height: 0,
    };
  }

  const mapped = points.map((pt) => {
    const videoX = cropRect.sx + (pt.x / canvasWidth) * cropRect.sw;
    const videoY = cropRect.sy + (pt.y / canvasHeight) * cropRect.sh;
    const unmirroredVideoX = mirrored ? videoWidth - videoX : videoX;
    const normX = (unmirroredVideoX - cropRect.visibleOffsetX) / cropRect.visibleWidth;
    const normY = (videoY - cropRect.visibleOffsetY) / cropRect.visibleHeight;
    return { x: normX, y: normY };
  });

  const xs = mapped.map((p) => p.x);
  const ys = mapped.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  return {
    minX,
    minY,
    maxX,
    maxY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    width: Math.max(0, maxX - minX),
    height: Math.max(0, maxY - minY),
  };
}

export function classifyBoxInRoi(
  box: BoundingBox,
  roi: NormalizedRect,
  edgeTolerance = 0.02
): RoiPlacement {
  const rLeft = roi.x;
  const rRight = roi.x + roi.width;
  const rTop = roi.y;
  const rBottom = roi.y + roi.height;

  const centerInside =
    box.centerX >= rLeft &&
    box.centerX <= rRight &&
    box.centerY >= rTop &&
    box.centerY <= rBottom;

  if (!centerInside) {
    return "OUTSIDE";
  }

  const fullyInside =
    box.minX >= rLeft - edgeTolerance &&
    box.maxX <= rRight + edgeTolerance &&
    box.minY >= rTop - edgeTolerance &&
    box.maxY <= rBottom + edgeTolerance;

  return fullyInside ? "FULLY_INSIDE" : "CENTER_INSIDE";
}

function distanceToRoiCenter(box: BoundingBox, roi: NormalizedRect): number {
  const rx = roi.x + roi.width / 2;
  const ry = roi.y + roi.height / 2;
  return Math.hypot(box.centerX - rx, box.centerY - ry);
}

/**
 * Spatial + validation candidate selector.
 * - Filters out invalid format / checksum readings.
 * - Filters out barcodes outside the central scanning rectangle.
 * - Prefers candidates fully inside the ROI over partially protruding ones.
 * - NEVER guesses when 2+ valid barcodes remain inside the scanning region.
 * - Contains zero hardcoded barcode values.
 */
export function selectBarcodeCandidate(
  rawCandidates: RawBarcodeCandidate[],
  roi: NormalizedRect
): CandidateSelectionResult {
  const evaluated: EvaluatedCandidate[] = [];
  const dedupeMap = new Map<string, EvaluatedCandidate>();

  for (const cand of rawCandidates) {
    const check = validateBarcode(cand.barcode, cand.format);
    const placement = classifyBoxInRoi(cand.boundingBox, roi);

    if (!check.valid || check.format === "UNSUPPORTED") {
      evaluated.push({
        barcode: check.barcode || cand.barcode,
        format: check.format,
        checksumValid: false,
        boundingBox: cand.boundingBox,
        roiPlacement: placement,
        selected: false,
        rejectionReason:
          check.format === "UNSUPPORTED" ? "UNSUPPORTED_FORMAT" : "INVALID_CHECKSUM",
      });
      continue;
    }

    const key = `${check.format}:${check.barcode}`;
    const existing = dedupeMap.get(key);
    if (!existing) {
      dedupeMap.set(key, {
        barcode: check.barcode,
        format: check.format,
        checksumValid: true,
        boundingBox: cand.boundingBox,
        roiPlacement: placement,
        selected: false,
        rejectionReason: placement === "OUTSIDE" ? "OUTSIDE_ROI" : null,
      });
    } else {
      // Keep the better-placed / more centered bounding box for identical barcode reads.
      const rank = (p: RoiPlacement) =>
        p === "FULLY_INSIDE" ? 2 : p === "CENTER_INSIDE" ? 1 : 0;
      if (
        rank(placement) > rank(existing.roiPlacement) ||
        (rank(placement) === rank(existing.roiPlacement) &&
          distanceToRoiCenter(cand.boundingBox, roi) <
            distanceToRoiCenter(existing.boundingBox, roi))
      ) {
        existing.boundingBox = cand.boundingBox;
        existing.roiPlacement = placement;
        existing.rejectionReason = placement === "OUTSIDE" ? "OUTSIDE_ROI" : null;
      }
    }
  }

  const validUnique = Array.from(dedupeMap.values());
  evaluated.push(...validUnique);

  if (validUnique.length === 0) {
    return {
      status: evaluated.length > 0 ? "INVALID_ONLY" : "NO_CANDIDATE_IN_ROI",
      selected: null,
      evaluated,
      message:
        evaluated.length > 0
          ? STATUS_MESSAGES.INVALID
          : "Place one barcode inside this box.",
    };
  }

  const fullyInside = validUnique.filter((c) => c.roiPlacement === "FULLY_INSIDE");
  const centerInside = validUnique.filter((c) => c.roiPlacement === "CENTER_INSIDE");

  if (fullyInside.length === 1) {
    const winner = fullyInside[0];
    winner.selected = true;
    winner.rejectionReason = null;
    for (const other of centerInside) {
      other.rejectionReason = "PARTIALLY_OUTSIDE_ROI";
    }
    return { status: "SELECTED", selected: winner, evaluated, message: null };
  }

  if (fullyInside.length >= 2) {
    for (const c of fullyInside) {
      c.rejectionReason = "MULTIPLE_VALID_IN_ROI";
    }
    for (const other of centerInside) {
      other.rejectionReason = "PARTIALLY_OUTSIDE_ROI";
    }
    return {
      status: "MULTIPLE_IN_ROI",
      selected: null,
      evaluated,
      message: STATUS_MESSAGES.UNCERTAIN,
    };
  }

  if (centerInside.length === 1) {
    const winner = centerInside[0];
    winner.selected = true;
    winner.rejectionReason = null;
    return { status: "SELECTED", selected: winner, evaluated, message: null };
  }

  if (centerInside.length >= 2) {
    for (const c of centerInside) {
      c.rejectionReason = "MULTIPLE_VALID_IN_ROI";
    }
    return {
      status: "MULTIPLE_IN_ROI",
      selected: null,
      evaluated,
      message: STATUS_MESSAGES.UNCERTAIN,
    };
  }

  return {
    status: "NO_CANDIDATE_IN_ROI",
    selected: null,
    evaluated,
    message: "Place one barcode inside this box.",
  };
}

/**
 * Standard GS1 Modulo-10 check-digit verification.
 * Weights alternate 3, 1, 3, 1... moving right-to-left from payload digits.
 */
export function isValidGs1Mod10(digits: string): boolean {
  if (!/^\d+$/.test(digits) || digits.length < 2) {
    return false;
  }
  const checkDigit = Number(digits[digits.length - 1]);
  let sum = 0;
  let weight = 3;
  for (let i = digits.length - 2; i >= 0; i--) {
    sum += Number(digits[i]) * weight;
    weight = weight === 3 ? 1 : 3;
  }
  const computed = (10 - (sum % 10)) % 10;
  return computed === checkDigit;
}

/**
 * Official GS1 UPC-E (8 digits: NS + 6 payload + check) -> UPC-A (12 digits) expansion.
 * Used solely for checksum verification; never alters the barcode value shown to users.
 */
export function expandUpceToUpca(upce: string): string | null {
  if (!/^[01]\d{7}$/.test(upce)) {
    return null;
  }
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

/**
 * Strictly validates barcode format, exact length, and GS1 checksum.
 * Never pads missing digits or modifies the barcode value.
 */
export function validateBarcode(
  rawBarcode: string,
  rawFormat?: string | null
): BarcodeValidationResult {
  const cleaned = (rawBarcode ?? "").trim().replace(/\s+/g, "");
  if (!cleaned) {
    return {
      valid: false,
      barcode: "",
      format: "UNSUPPORTED",
      reason: "Enter a product barcode.",
    };
  }
  if (!/^\d+$/.test(cleaned)) {
    return {
      valid: false,
      barcode: cleaned,
      format: "UNSUPPORTED",
      reason: "Unsupported barcode characters. Retail food barcodes contain digits only.",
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

  if (fmt === "EAN_13") {
    if (cleaned.length !== 13) {
      return { valid: false, barcode: cleaned, format: fmt, reason: "EAN-13 must have exactly 13 digits." };
    }
    return isValidGs1Mod10(cleaned)
      ? { valid: true, barcode: cleaned, format: fmt, reason: null }
      : { valid: false, barcode: cleaned, format: fmt, reason: "Invalid EAN-13 checksum." };
  }

  if (fmt === "EAN_8") {
    if (cleaned.length !== 8) {
      return { valid: false, barcode: cleaned, format: fmt, reason: "EAN-8 must have exactly 8 digits." };
    }
    return isValidGs1Mod10(cleaned)
      ? { valid: true, barcode: cleaned, format: fmt, reason: null }
      : { valid: false, barcode: cleaned, format: fmt, reason: "Invalid EAN-8 checksum." };
  }

  if (fmt === "UPC_A") {
    if (cleaned.length !== 12) {
      return { valid: false, barcode: cleaned, format: fmt, reason: "UPC-A must have exactly 12 digits." };
    }
    return isValidGs1Mod10(cleaned)
      ? { valid: true, barcode: cleaned, format: fmt, reason: null }
      : { valid: false, barcode: cleaned, format: fmt, reason: "Invalid UPC-A checksum." };
  }

  if (fmt === "UPC_E") {
    if (cleaned.length !== 8 || (cleaned[0] !== "0" && cleaned[0] !== "1")) {
      return { valid: false, barcode: cleaned, format: fmt, reason: "UPC-E must have 8 digits starting with 0 or 1." };
    }
    const expanded = expandUpceToUpca(cleaned);
    return expanded && isValidGs1Mod10(expanded)
      ? { valid: true, barcode: cleaned, format: fmt, reason: null }
      : { valid: false, barcode: cleaned, format: fmt, reason: "Invalid UPC-E checksum." };
  }

  // No format hint provided (e.g. manual entry): infer solely by exact length + GS1 checksum.
  if (cleaned.length === 13) {
    return isValidGs1Mod10(cleaned)
      ? { valid: true, barcode: cleaned, format: "EAN_13", reason: null }
      : { valid: false, barcode: cleaned, format: "EAN_13", reason: "Invalid EAN-13 checksum." };
  }
  if (cleaned.length === 12) {
    return isValidGs1Mod10(cleaned)
      ? { valid: true, barcode: cleaned, format: "UPC_A", reason: null }
      : { valid: false, barcode: cleaned, format: "UPC_A", reason: "Invalid UPC-A checksum." };
  }
  if (cleaned.length === 8) {
    if (isValidGs1Mod10(cleaned)) {
      return { valid: true, barcode: cleaned, format: "EAN_8", reason: null };
    }
    if (cleaned[0] === "0" || cleaned[0] === "1") {
      const expanded = expandUpceToUpca(cleaned);
      if (expanded && isValidGs1Mod10(expanded)) {
        return { valid: true, barcode: cleaned, format: "UPC_E", reason: null };
      }
    }
    return { valid: false, barcode: cleaned, format: "EAN_8", reason: "Invalid EAN-8 / UPC-E checksum." };
  }

  return {
    valid: false,
    barcode: cleaned,
    format: "UNSUPPORTED",
    reason: `Incomplete or unsupported barcode length (${cleaned.length} digits). Expected 8, 12, or 13 digits.`,
  };
}

interface ReadingEntry {
  barcode: string;
  format: SupportedBarcodeFormat;
  timestampMs: number;
  frameSignature?: string;
}

export interface StabilityTrackerConfig {
  requiredMatches?: number;
  ean8RequiredMatches?: number;
  windowMs?: number;
  minFrameGapMs?: number;
}

/**
 * Multi-frame barcode stability validator.
 * - Rejects invalid checksums and unsupported formats.
 * - Ignores repeated callbacks from the same unchanged frame.
 * - Flags UNCERTAIN when conflicting barcodes appear in the active window.
 * - Requires stronger consistency (default 4 frames) for EAN-8 because short
 *   8-digit reads have a high false-positive rate in noisy/blurry frames.
 */
export class BarcodeStabilityTracker {
  private readonly requiredMatches: number;
  private readonly ean8RequiredMatches: number;
  private readonly windowMs: number;
  private readonly minFrameGapMs: number;

  private readings: ReadingEntry[] = [];
  private lastAcceptedTimestampMs = -Infinity;
  private lastAcceptedSignature: string | undefined;
  private consecutiveMisses = 0;
  private readonly maxMissesBeforeReset = 4;

  constructor(config: StabilityTrackerConfig = {}) {
    this.requiredMatches = config.requiredMatches ?? 3;
    this.ean8RequiredMatches = config.ean8RequiredMatches ?? 4;
    this.windowMs = config.windowMs ?? 2500;
    this.minFrameGapMs = config.minFrameGapMs ?? 120;
  }

  reset(): void {
    this.readings = [];
    this.lastAcceptedTimestampMs = -Infinity;
    this.lastAcceptedSignature = undefined;
    this.consecutiveMisses = 0;
  }

  /**
   * Tracks frames where no barcode is visible inside the ROI and resets stability
   * if the barcode disappears for several consecutive frames.
   */
  recordMiss(): void {
    this.consecutiveMisses++;
    if (this.consecutiveMisses >= this.maxMissesBeforeReset) {
      this.readings = [];
      this.lastAcceptedSignature = undefined;
    }
  }

  /**
   * Records a frame where multiple valid barcodes remain inside the ROI simultaneously.
   * Immediately resets stability and asks the user to isolate one barcode.
   */
  recordConflict(conflictingBarcodes: string[]): StabilityUpdate {
    this.readings = [];
    this.lastAcceptedSignature = undefined;
    this.consecutiveMisses = 0;
    return {
      state: "UNCERTAIN",
      barcode: null,
      format: null,
      matchCount: 0,
      requiredMatches: this.requiredMatches,
      statusMessage: STATUS_MESSAGES.UNCERTAIN,
      guidance: STATUS_MESSAGES.UNCERTAIN,
      conflictingBarcodes,
    };
  }

  recordReading(
    rawBarcode: string,
    rawFormat: string | null | undefined,
    timestampMs: number,
    frameSignature?: string
  ): StabilityUpdate {
    const validation = validateBarcode(rawBarcode, rawFormat);
    if (!validation.valid || validation.format === "UNSUPPORTED") {
      return {
        state: "INVALID",
        barcode: validation.barcode || null,
        format: validation.format,
        matchCount: 0,
        requiredMatches: this.requiredMatches,
        statusMessage: STATUS_MESSAGES.INVALID,
        guidance: validation.reason ?? "Place one barcode inside this box.",
        conflictingBarcodes: [],
      };
    }

    this.consecutiveMisses = 0;

    // Prevent counting repeated callbacks from the exact same unchanged frame.
    if (
      timestampMs - this.lastAcceptedTimestampMs < this.minFrameGapMs ||
      (frameSignature !== undefined &&
        this.lastAcceptedSignature !== undefined &&
        frameSignature === this.lastAcceptedSignature)
    ) {
      const targetReq = this.requiredFor(validation.format);
      const count = this.readings.filter((r) => r.barcode === validation.barcode).length;
      return {
        state: count >= targetReq ? "VALID" : "DETECTED",
        barcode: validation.barcode,
        format: validation.format,
        matchCount: count,
        requiredMatches: targetReq,
        statusMessage: count >= targetReq ? STATUS_MESSAGES.VALID : STATUS_MESSAGES.DETECTED,
        guidance: "Hold the camera steady.",
        conflictingBarcodes: [],
      };
    }

    this.lastAcceptedTimestampMs = timestampMs;
    this.lastAcceptedSignature = frameSignature;

    // Prune stale readings outside the rolling window.
    this.readings = this.readings.filter(
      (r) => timestampMs - r.timestampMs <= this.windowMs
    );

    // If the user switched to a different barcode across separate frames, reset to the new code.
    const previousCode = this.readings[this.readings.length - 1]?.barcode;
    if (previousCode && previousCode !== validation.barcode) {
      const prevCodes = Array.from(new Set([...this.readings.map((r) => r.barcode), validation.barcode]));
      this.readings = [
        {
          barcode: validation.barcode,
          format: validation.format,
          timestampMs,
          frameSignature,
        },
      ];
      return {
        state: "UNCERTAIN",
        barcode: null,
        format: null,
        matchCount: 1,
        requiredMatches: this.requiredFor(validation.format),
        statusMessage: STATUS_MESSAGES.UNCERTAIN,
        guidance: "Place one barcode inside this box.",
        conflictingBarcodes: prevCodes,
      };
    }

    this.readings.push({
      barcode: validation.barcode,
      format: validation.format,
      timestampMs,
      frameSignature,
    });

    const required = this.requiredFor(validation.format);
    const matchCount = this.readings.length;
    if (matchCount >= required) {
      return {
        state: "VALID",
        barcode: validation.barcode,
        format: validation.format,
        matchCount,
        requiredMatches: required,
        statusMessage: STATUS_MESSAGES.VALID,
        guidance: null,
        conflictingBarcodes: [],
      };
    }

    return {
      state: "DETECTED",
      barcode: validation.barcode,
      format: validation.format,
      matchCount,
      requiredMatches: required,
      statusMessage: STATUS_MESSAGES.DETECTED,
      guidance: "Hold the camera steady.",
      conflictingBarcodes: [],
    };
  }

  private requiredFor(format: SupportedBarcodeFormat): number {
    return format === "EAN_8" ? this.ean8RequiredMatches : this.requiredMatches;
  }
}

/**
 * Lightweight frame quality check (brightness, edge sharpness, and frame signature).
 * Pure pixel math — no DOM dependencies so it is directly unit-testable.
 */
export function assessFrameQuality(
  rgbaData: Uint8ClampedArray | number[],
  width: number,
  height: number,
  options?: { minSharpness?: number; minBrightness?: number; maxBrightness?: number }
): FrameQualityResult {
  const minSharpness = options?.minSharpness ?? 120;
  const minBrightness = options?.minBrightness ?? 42;
  const maxBrightness = options?.maxBrightness ?? 235;

  if (width < 4 || height < 4 || rgbaData.length < width * height * 4) {
    return {
      acceptable: false,
      sharpness: 0,
      brightness: 0,
      issue: "BLURRY",
      guidance: "Move closer to the barcode.",
      signature: "empty",
    };
  }

  // Sample every 2nd pixel on a grid for speed.
  const stepX = Math.max(2, Math.floor(width / 120));
  const stepY = Math.max(2, Math.floor(height / 60));

  let lumSum = 0;
  let lumCount = 0;
  let lapSum = 0;
  let lapSqSum = 0;
  let lapCount = 0;

  const lumaAt = (x: number, y: number): number => {
    const idx = (y * width + x) * 4;
    return (
      0.299 * rgbaData[idx] +
      0.587 * rgbaData[idx + 1] +
      0.114 * rgbaData[idx + 2]
    );
  };

  for (let y = stepY; y < height - stepY; y += stepY) {
    for (let x = stepX; x < width - stepX; x += stepX) {
      const c = lumaAt(x, y);
      lumSum += c;
      lumCount++;

      // Discrete Laplacian approximation for sharpness/edge contrast.
      const lap =
        4 * c -
        lumaAt(x - stepX, y) -
        lumaAt(x + stepX, y) -
        lumaAt(x, y - stepY) -
        lumaAt(x, y + stepY);
      lapSum += lap;
      lapSqSum += lap * lap;
      lapCount++;
    }
  }

  const brightness = lumCount > 0 ? lumSum / lumCount : 0;
  const lapMean = lapCount > 0 ? lapSum / lapCount : 0;
  const sharpness =
    lapCount > 0 ? Math.max(0, lapSqSum / lapCount - lapMean * lapMean) : 0;

  // Compact 4x4 grid brightness signature to detect unchanged static frames.
  const sigParts: string[] = [];
  for (let gy = 0; gy < 4; gy++) {
    const y = Math.floor(((gy + 0.5) * height) / 4);
    for (let gx = 0; gx < 4; gx++) {
      const x = Math.floor(((gx + 0.5) * width) / 4);
      sigParts.push(Math.round(lumaAt(x, y) / 4).toString(36));
    }
  }
  const signature = sigParts.join("");

  if (brightness < minBrightness) {
    return {
      acceptable: false,
      sharpness,
      brightness,
      issue: "TOO_DARK",
      guidance: "Improve lighting.",
      signature,
    };
  }
  if (brightness > maxBrightness) {
    return {
      acceptable: false,
      sharpness,
      brightness,
      issue: "TOO_BRIGHT",
      guidance: "Reduce glare and improve lighting.",
      signature,
    };
  }
  if (sharpness < minSharpness) {
    return {
      acceptable: false,
      sharpness,
      brightness,
      issue: "BLURRY",
      guidance: "Hold the camera steady. Move closer to the barcode.",
      signature,
    };
  }

  return {
    acceptable: true,
    sharpness,
    brightness,
    issue: "OK",
    guidance: null,
    signature,
  };
}

export function classifyLookupError(
  err: unknown,
  httpStatus?: number,
  apiCode?: string
): LookupErrorKind {
  if (apiCode === "INVALID_BARCODE" || httpStatus === 400) {
    return "INVALID_BARCODE";
  }
  if (httpStatus === 404) {
    return "NOT_FOUND";
  }
  if (httpStatus !== undefined && httpStatus >= 500) {
    return "SERVER_ERROR";
  }
  if (err instanceof TypeError) {
    return "NETWORK_ERROR";
  }
  const msg = err instanceof Error ? err.message.toLowerCase() : "";
  if (msg.includes("network") || msg.includes("failed to fetch")) {
    return "NETWORK_ERROR";
  }
  return "SERVER_ERROR";
}
