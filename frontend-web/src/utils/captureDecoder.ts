import {
  BarcodeFormat,
  BinaryBitmap,
  DecodeHintType,
  GlobalHistogramBinarizer,
  HybridBinarizer,
  MultiFormatOneDReader,
  RGBLuminanceSource,
} from "@zxing/library";
import {
  validateBarcode,
  type BarcodeValidationResult,
  type NormalizedRect,
  type SupportedBarcodeFormat,
} from "./barcodeValidator.ts";

export const SUPPORTED_BARCODE_FORMAT_NAMES = [
  "EAN_13",
  "EAN_8",
  "UPC_A",
  "UPC_E",
] as const;

const SUPPORTED_FORMATS = [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
];

const NATIVE_FORMATS = ["ean_13", "ean_8", "upc_a", "upc_e"] as const;

export interface CapturedCandidate {
  barcode: string;
  format: SupportedBarcodeFormat;
  pass: string;
}

export interface CaptureDecodeDiagnostics {
  originalWidth: number;
  originalHeight: number;
  trimmedRect: { x: number; y: number; width: number; height: number };
  cropWidth: number;
  cropHeight: number;
  selectedFormats: readonly string[];
  attempts: number;
  errors: string[];
  detectedValues: { barcode: string; format: string; checksumValid: boolean; pass: string }[];
  finalStatus: "FOUND_ONE" | "MULTIPLE" | "NOT_FOUND";
  winningPass: string | null;
}

export interface CaptureDecodeResult {
  status: "FOUND_ONE" | "MULTIPLE" | "NOT_FOUND";
  candidate: CapturedCandidate | null;
  candidates: CapturedCandidate[];
  attempts: number;
  diagnostics: CaptureDecodeDiagnostics;
}

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<Array<{ rawValue?: string; format?: string }>>;
}

interface BarcodeDetectorConstructor {
  new (options?: { formats?: readonly string[] }): BarcodeDetectorLike;
}

function getNativeDetector(): BarcodeDetectorLike | null {
  try {
    const win = window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor };
    if (!win.BarcodeDetector) return null;
    return new win.BarcodeDetector({ formats: NATIVE_FORMATS });
  } catch {
    return null;
  }
}

export function rgbaToLuminance(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): Uint8ClampedArray {
  const len = width * height;
  const lum = new Uint8ClampedArray(len);
  for (let i = 0; i < len; i++) {
    const p = i * 4;
    lum[i] = Math.round(0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2]);
  }
  return lum;
}

/**
 * Detects and trims black letterbox/pillarbox borders around the actual camera image
 * so dark margins never distort ROI crop coordinates or histogram thresholds.
 */
export function detectActiveImageBounds(
  lum: Uint8ClampedArray,
  width: number,
  height: number,
  blackThreshold = 18
): { x: number; y: number; width: number; height: number } {
  if (width < 8 || height < 8) {
    return { x: 0, y: 0, width, height };
  }

  let left = 0;
  let right = width - 1;
  let top = 0;
  let bottom = height - 1;

  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let y = 0; y < height; y += 2) sum += lum[y * width + x];
    const mean = sum / Math.ceil(height / 2);
    if (mean > blackThreshold) {
      left = x;
      break;
    }
  }
  for (let x = width - 1; x >= left; x--) {
    let sum = 0;
    for (let y = 0; y < height; y += 2) sum += lum[y * width + x];
    const mean = sum / Math.ceil(height / 2);
    if (mean > blackThreshold) {
      right = x;
      break;
    }
  }
  for (let y = 0; y < height; y++) {
    let sum = 0;
    for (let x = left; x <= right; x += 2) sum += lum[y * width + x];
    const mean = sum / Math.ceil((right - left + 1) / 2);
    if (mean > blackThreshold) {
      top = y;
      break;
    }
  }
  for (let y = height - 1; y >= top; y--) {
    let sum = 0;
    for (let x = left; x <= right; x += 2) sum += lum[y * width + x];
    const mean = sum / Math.ceil((right - left + 1) / 2);
    if (mean > blackThreshold) {
      bottom = y;
      break;
    }
  }

  const trimmedW = Math.max(1, right - left + 1);
  const trimmedH = Math.max(1, bottom - top + 1);

  // Guard against trimming away almost everything on very dark images.
  if (trimmedW < width * 0.25 || trimmedH < height * 0.25) {
    return { x: 0, y: 0, width, height };
  }
  return { x: left, y: top, width: trimmedW, height: trimmedH };
}

export function stretchContrastLuminance(lum: Uint8ClampedArray): Uint8ClampedArray {
  let min = 255;
  let max = 0;
  for (let i = 0; i < lum.length; i++) {
    if (lum[i] < min) min = lum[i];
    if (lum[i] > max) max = lum[i];
  }
  const range = Math.max(1, max - min);
  const out = new Uint8ClampedArray(lum.length);
  for (let i = 0; i < lum.length; i++) {
    const v = ((lum[i] - min) / range) * 255;
    const centered = v - 128;
    out[i] = Math.min(255, Math.max(0, Math.round(128 + centered * 1.25)));
  }
  return out;
}

/**
 * Otsu global thresholding binarization — separates dark barcode bars cleanly from
 * glossy or tinted backgrounds without guessing a hardcoded brightness cutoff.
 */
export function otsuThresholdLuminance(lum: Uint8ClampedArray): Uint8ClampedArray {
  const hist = new Uint32Array(256);
  for (let i = 0; i < lum.length; i++) hist[lum[i]]++;

  const total = lum.length;
  let sumAll = 0;
  for (let t = 0; t < 256; t++) sumAll += t * hist[t];

  let sumBg = 0;
  let wBg = 0;
  let maxVar = -1;
  let threshold = 128;

  for (let t = 0; t < 256; t++) {
    wBg += hist[t];
    if (wBg === 0) continue;
    const wFg = total - wBg;
    if (wFg === 0) break;
    sumBg += t * hist[t];
    const meanBg = sumBg / wBg;
    const meanFg = (sumAll - sumBg) / wFg;
    const betweenVar = wBg * wFg * (meanBg - meanFg) * (meanBg - meanFg);
    if (betweenVar > maxVar) {
      maxVar = betweenVar;
      threshold = t;
    }
  }

  const out = new Uint8ClampedArray(lum.length);
  for (let i = 0; i < lum.length; i++) {
    out[i] = lum[i] > threshold ? 255 : 0;
  }
  return out;
}

export function sharpenLuminance(
  lum: Uint8ClampedArray,
  width: number,
  height: number
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(lum.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        out[idx] = lum[idx];
        continue;
      }
      const val =
        5 * lum[idx] -
        lum[idx - 1] -
        lum[idx + 1] -
        lum[idx - width] -
        lum[idx + width];
      out[idx] = val < 0 ? 0 : val > 255 ? 255 : val;
    }
  }
  return out;
}

function createOneDReader(tryHarder: boolean): MultiFormatOneDReader {
  const hints = new Map();
  hints.set(DecodeHintType.POSSIBLE_FORMATS, SUPPORTED_FORMATS);
  hints.set(DecodeHintType.TRY_HARDER, tryHarder);
  return new MultiFormatOneDReader(hints);
}

/**
 * Pure-luminance 1D barcode decoder supporting BOTH GlobalHistogramBinarizer
 * (optimal for 1D retail EAN-13/UPC bars) AND HybridBinarizer (shadows/glare).
 */
export function decodeFromLuminance(
  lum: Uint8ClampedArray,
  width: number,
  height: number,
  tryHarder = true,
  onInvalid?: (value: string, format: string) => void
): BarcodeValidationResult | null {
  const reader = createOneDReader(tryHarder);
  const src = new RGBLuminanceSource(lum, width, height);

  for (const binarizer of [new GlobalHistogramBinarizer(src), new HybridBinarizer(src)]) {
    try {
      const res = reader.decode(new BinaryBitmap(binarizer));
      const text = res.getText().trim();
      const fmt = BarcodeFormat[res.getBarcodeFormat()] ?? "UNSUPPORTED";
      const check = validateBarcode(text, fmt);
      if (check.valid && check.format !== "UNSUPPORTED") {
        return check;
      }
      onInvalid?.(text, fmt);
    } catch {
      // Try next binarizer
    }
  }
  return null;
}

function extractSubCanvas(
  source: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  scale = 1
): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(40, Math.round(sw * scale));
  c.height = Math.max(40, Math.round(sh * scale));
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (ctx) {
    ctx.imageSmoothingEnabled = scale === 1;
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, c.width, c.height);
  }
  return c;
}

function transformCanvas(
  source: HTMLCanvasElement,
  rotationDeg: 0 | 90 | 180 | 270,
  flipHorizontal = false,
  scale = 1
): HTMLCanvasElement {
  const c = document.createElement("canvas");
  const swap = rotationDeg === 90 || rotationDeg === 270;
  c.width = Math.round((swap ? source.height : source.width) * scale);
  c.height = Math.round((swap ? source.width : source.height) * scale);
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return c;

  ctx.imageSmoothingEnabled = scale === 1;
  ctx.save();
  ctx.translate(c.width / 2, c.height / 2);
  if (rotationDeg !== 0) {
    ctx.rotate((rotationDeg * Math.PI) / 180);
  }
  if (flipHorizontal) {
    ctx.scale(-scale, scale);
  } else if (scale !== 1) {
    ctx.scale(scale, scale);
  }
  ctx.drawImage(source, -source.width / 2, -source.height / 2);
  ctx.restore();
  return c;
}

function getCanvasLum(canvas: HTMLCanvasElement): Uint8ClampedArray | null {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return rgbaToLuminance(img.data, canvas.width, canvas.height);
}

/**
 * Robust 6-attempt bounded barcode decoding pipeline:
 * 1. Original captured image (auto-trimmed of black side/top/bottom borders)
 * 2. Cropped barcode region (preserving quiet zones & guard patterns)
 * 3. Grayscale cropped region (raw + 2x upscale)
 * 4. Contrast-enhanced grayscale
 * 5. Otsu binarization / thresholding
 * 6. Rotated (180°, 90°, 270°) & horizontally flipped variants
 *
 * Uses weighted consensus voting so a lone aggressive-sharpen misread cannot beat
 * an unmodified barcode read that passes GS1 checksum.
 */
export function decodeCapturedImage(
  fullCanvas: HTMLCanvasElement,
  roiRect?: NormalizedRect
): CaptureDecodeResult {
  const errors: string[] = [];
  const detectedValues: CaptureDecodeDiagnostics["detectedValues"] = [];
  const votes = new Map<string, { candidate: CapturedCandidate; score: number; count: number }>();

  // Step 0: Detect active non-black camera region to avoid letterbox distortion.
  const fullLum = getCanvasLum(fullCanvas);
  const trimmed = fullLum
    ? detectActiveImageBounds(fullLum, fullCanvas.width, fullCanvas.height)
    : { x: 0, y: 0, width: fullCanvas.width, height: fullCanvas.height };

  const activeCanvas =
    trimmed.width < fullCanvas.width || trimmed.height < fullCanvas.height
      ? extractSubCanvas(fullCanvas, trimmed.x, trimmed.y, trimmed.width, trimmed.height)
      : fullCanvas;

  // Map normalized ROI relative to the active trimmed image region.
  const rx = roiRect ? Math.max(0, Math.floor(roiRect.x * activeCanvas.width)) : 0;
  const ry = roiRect ? Math.max(0, Math.floor(roiRect.y * activeCanvas.height)) : 0;
  const rw = roiRect
    ? Math.max(40, Math.min(activeCanvas.width - rx, Math.floor(roiRect.width * activeCanvas.width)))
    : activeCanvas.width;
  const rh = roiRect
    ? Math.max(40, Math.min(activeCanvas.height - ry, Math.floor(roiRect.height * activeCanvas.height)))
    : activeCanvas.height;

  const roiCanvas = roiRect ? extractSubCanvas(activeCanvas, rx, ry, rw, rh) : activeCanvas;

  let attempts = 0;

  const recordHit = (passName: string, weight: number, hit: BarcodeValidationResult | null) => {
    if (!hit || hit.format === "UNSUPPORTED") return;
    detectedValues.push({
      barcode: hit.barcode,
      format: hit.format,
      checksumValid: true,
      pass: passName,
    });
    const prev = votes.get(hit.barcode);
    if (prev) {
      prev.score += weight;
      prev.count += 1;
    } else {
      votes.set(hit.barcode, {
        candidate: { barcode: hit.barcode, format: hit.format, pass: passName },
        score: weight,
        count: 1,
      });
    }
  };

  const onInvalid = (passName: string) => (val: string, fmt: string) => {
    detectedValues.push({
      barcode: val,
      format: fmt,
      checksumValid: false,
      pass: passName,
    });
    errors.push(`${passName}: checksum failed for ${val} (${fmt})`);
  };

  const runLumPass = (
    passName: string,
    weight: number,
    canvas: HTMLCanvasElement,
    transform?: (lum: Uint8ClampedArray, w: number, h: number) => Uint8ClampedArray
  ) => {
    attempts++;
    const base = getCanvasLum(canvas);
    if (!base) {
      errors.push(`${passName}: canvas context unavailable`);
      return;
    }
    const processed = transform ? transform(base, canvas.width, canvas.height) : base;
    const hit = decodeFromLuminance(processed, canvas.width, canvas.height, true, onInvalid(passName));
    recordHit(passName, weight, hit);
  };

  const earlyConfirmed = () => {
    if (votes.size !== 1) return false;
    const only = Array.from(votes.values())[0];
    return only.count >= 2 && only.score >= 5;
  };

  // ATTEMPT 1: Original active image (auto-trimmed of black borders)
  runLumPass("attempt1_original", 3, activeCanvas);

  // ATTEMPT 2: Cropped barcode region (quiet zones + guard patterns preserved)
  if (roiRect) {
    runLumPass("attempt2_roi_crop", 3, roiCanvas);
  }

  // ATTEMPT 3: Grayscale 2x upscale of cropped region
  if (!earlyConfirmed()) {
    runLumPass("attempt3_roi_2x_grayscale", 2, transformCanvas(roiCanvas, 0, false, 2));
  }

  // ATTEMPT 4: Contrast-enhanced grayscale
  if (!earlyConfirmed()) {
    runLumPass("attempt4_roi_contrast", 2, roiCanvas, (l) => stretchContrastLuminance(l));
    if (!earlyConfirmed()) {
      runLumPass("attempt4_full_contrast", 2, activeCanvas, (l) => stretchContrastLuminance(l));
    }
  }

  // ATTEMPT 5: Otsu binarization / thresholding (handles glossy/dark packaging around white box)
  if (!earlyConfirmed()) {
    runLumPass("attempt5_roi_otsu", 2, roiCanvas, (l) => otsuThresholdLuminance(l));
    if (!earlyConfirmed()) {
      runLumPass("attempt5_roi_sharpen_otsu", 1, roiCanvas, (l, w, h) =>
        otsuThresholdLuminance(sharpenLuminance(stretchContrastLuminance(l), w, h))
      );
    }
  }

  // ATTEMPT 6: Rotated (180°, 90°, 270°) & horizontally flipped variants
  if (!earlyConfirmed()) {
    for (const [label, deg, flip] of [
      ["attempt6_rot_180", 180, false],
      ["attempt6_rot_90", 90, false],
      ["attempt6_rot_270", 270, false],
      ["attempt6_flip_h", 0, true],
    ] as const) {
      if (earlyConfirmed()) break;
      runLumPass(label, 1, transformCanvas(roiCanvas, deg, flip, 1), (l) =>
        stretchContrastLuminance(l)
      );
    }
  }

  const ranked = Array.from(votes.values()).sort(
    (a, b) => b.score - a.score || b.count - a.count
  );
  const candidates = ranked.map((r) => r.candidate);

  let finalStatus: CaptureDecodeResult["status"] = "NOT_FOUND";
  let winner: CapturedCandidate | null = null;

  if (ranked.length === 1) {
    // Accept any unmodified hit (score >= 3), agreeing multi-pass hit (count >= 2),
    // or clean single Otsu/contrast hit (score >= 2) when no other barcode conflicts.
    if (ranked[0].score >= 2 || ranked[0].count >= 2) {
      finalStatus = "FOUND_ONE";
      winner = ranked[0].candidate;
    } else {
      errors.push(
        `Low-confidence single hit rejected: ${ranked[0].candidate.barcode} (${ranked[0].candidate.pass})`
      );
    }
  } else if (ranked.length > 1) {
    if (ranked[0].score >= ranked[1].score + 3 && ranked[0].count >= 2) {
      finalStatus = "FOUND_ONE";
      winner = ranked[0].candidate;
    } else {
      finalStatus = "MULTIPLE";
    }
  }

  return {
    status: finalStatus,
    candidate: winner,
    candidates,
    attempts,
    diagnostics: {
      originalWidth: fullCanvas.width,
      originalHeight: fullCanvas.height,
      trimmedRect: trimmed,
      cropWidth: roiCanvas.width,
      cropHeight: roiCanvas.height,
      selectedFormats: SUPPORTED_BARCODE_FORMAT_NAMES,
      attempts,
      errors,
      detectedValues,
      finalStatus,
      winningPass: winner?.pass ?? null,
    },
  };
}

/**
 * Best-effort async decoder: tries native hardware-accelerated BarcodeDetector first
 * (Edge / Chrome / Android WebView) then falls back to the 6-attempt ZXing pipeline.
 */
export async function decodeCapturedImageAsync(
  fullCanvas: HTMLCanvasElement,
  roiRect?: NormalizedRect
): Promise<CaptureDecodeResult> {
  const native = getNativeDetector();
  if (native) {
    try {
      const fullLum = getCanvasLum(fullCanvas);
      const trimmed = fullLum
        ? detectActiveImageBounds(fullLum, fullCanvas.width, fullCanvas.height)
        : { x: 0, y: 0, width: fullCanvas.width, height: fullCanvas.height };
      const activeCanvas =
        trimmed.width < fullCanvas.width || trimmed.height < fullCanvas.height
          ? extractSubCanvas(fullCanvas, trimmed.x, trimmed.y, trimmed.width, trimmed.height)
          : fullCanvas;

      const foundMap = new Map<string, CapturedCandidate>();
      const hits = await native.detect(activeCanvas);
      const detectedValues: CaptureDecodeDiagnostics["detectedValues"] = [];
      for (const h of hits) {
        if (!h.rawValue) continue;
        const check = validateBarcode(h.rawValue, h.format);
        detectedValues.push({
          barcode: h.rawValue,
          format: h.format ?? "UNKNOWN",
          checksumValid: check.valid,
          pass: "native_barcode_detector",
        });
        if (check.valid && check.format !== "UNSUPPORTED") {
          foundMap.set(check.barcode, {
            barcode: check.barcode,
            format: check.format,
            pass: "native_barcode_detector",
          });
        }
      }
      if (foundMap.size > 0) {
        const candidates = Array.from(foundMap.values());
        const status = candidates.length === 1 ? "FOUND_ONE" : "MULTIPLE";
        const winner = candidates.length === 1 ? candidates[0] : null;
        return {
          status,
          candidate: winner,
          candidates,
          attempts: 1,
          diagnostics: {
            originalWidth: fullCanvas.width,
            originalHeight: fullCanvas.height,
            trimmedRect: trimmed,
            cropWidth: activeCanvas.width,
            cropHeight: activeCanvas.height,
            selectedFormats: SUPPORTED_BARCODE_FORMAT_NAMES,
            attempts: 1,
            errors: [],
            detectedValues,
            finalStatus: status,
            winningPass: winner?.pass ?? null,
          },
        };
      }
    } catch {
      // Fall through cleanly to the 6-attempt ZXing pipeline.
    }
  }

  return decodeCapturedImage(fullCanvas, roiRect);
}

/**
 * Fast live-frame helper using GlobalHistogramBinarizer (optimal for 1D retail barcodes).
 */
export function decodeLiveFrameWithPoints(
  canvas: HTMLCanvasElement
): { text: string; format: string; points: { x: number; y: number }[] } | null {
  const lum = getCanvasLum(canvas);
  if (!lum) return null;
  const src = new RGBLuminanceSource(lum, canvas.width, canvas.height);
  const reader = createOneDReader(false);

  for (const binarizer of [new GlobalHistogramBinarizer(src), new HybridBinarizer(src)]) {
    try {
      const res = reader.decode(new BinaryBitmap(binarizer));
      const text = res.getText().trim();
      if (!text) continue;
      const format = BarcodeFormat[res.getBarcodeFormat()] ?? "UNSUPPORTED";
      const pts = (res.getResultPoints() ?? []).map((p) => ({ x: p.getX(), y: p.getY() }));
      return { text, format, points: pts };
    } catch {
      // Try next binarizer
    }
  }
  return null;
}
