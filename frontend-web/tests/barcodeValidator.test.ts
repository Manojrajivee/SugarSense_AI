import test from "node:test";
import assert from "node:assert/strict";
import {
  BarcodeStabilityTracker,
  STATUS_MESSAGES,
  assessFrameQuality,
  classifyBoxInRoi,
  classifyLookupError,
  computeVisibleRoiInVideo,
  mapPointsToOverlayBox,
  selectBarcodeCandidate,
  validateBarcode,
  type NormalizedRect,
} from "../src/utils/barcodeValidator.ts";

const TEST_ROI: NormalizedRect = { x: 0.14, y: 0.30, width: 0.72, height: 0.40 };

function makeBox(minX: number, minY: number, maxX: number, maxY: number) {
  return {
    minX,
    minY,
    maxX,
    maxY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
    width: maxX - minX,
    height: maxY - minY,
  };
}

test("validates known correct EAN-13 (Nutella 3017620422003 & GS1 5901234123457)", () => {
  const a = validateBarcode("3017620422003", "EAN_13");
  assert.equal(a.valid, true);
  assert.equal(a.format, "EAN_13");

  const b = validateBarcode("5901234123457", "EAN_13");
  assert.equal(b.valid, true);
  assert.equal(b.format, "EAN_13");
});

test("rejects incorrect EAN-13 checksum", () => {
  const res = validateBarcode("3017620422004", "EAN_13");
  assert.equal(res.valid, false);
  assert.equal(res.format, "EAN_13");
});

test("validates correct EAN-8 and rejects incorrect EAN-8 checksum", () => {
  const ok = validateBarcode("96385074", "EAN_8");
  assert.equal(ok.valid, true);
  assert.equal(ok.format, "EAN_8");

  const bad = validateBarcode("96385075", "EAN_8");
  assert.equal(bad.valid, false);
});

test("validates correct UPC-A and rejects incorrect UPC-A checksum", () => {
  const ok = validateBarcode("036000291452", "UPC_A");
  assert.equal(ok.valid, true);
  assert.equal(ok.format, "UPC_A");

  const bad = validateBarcode("036000291453", "UPC_A");
  assert.equal(bad.valid, false);
});

test("validates correct UPC-E (04252614) and rejects incorrect UPC-E", () => {
  const ok = validateBarcode("04252614", "UPC_E");
  assert.equal(ok.valid, true);
  assert.equal(ok.format, "UPC_E");

  const bad = validateBarcode("04252615", "UPC_E");
  assert.equal(bad.valid, false);
});

test("rejects unsupported format and incomplete lengths without modifying digits", () => {
  assert.equal(validateBarcode("3017620422003", "CODE_128").valid, false);
  assert.equal(validateBarcode("123456").valid, false);
  assert.equal(validateBarcode("7742446").valid, false);
});

test("single reading of false-positive EAN-8 77424464 is NOT accepted immediately", () => {
  const tracker = new BarcodeStabilityTracker({ requiredMatches: 3, ean8RequiredMatches: 4 });
  const r1 = tracker.recordReading("77424464", "EAN_8", 1000, "sig1");
  assert.equal(r1.state, "DETECTED");
  assert.equal(r1.matchCount, 1);
  assert.equal(r1.requiredMatches, 4);
  assert.equal(r1.statusMessage, STATUS_MESSAGES.DETECTED);
});

test("repeated identical callbacks from same unchanged frame do not double-count", () => {
  const tracker = new BarcodeStabilityTracker({ requiredMatches: 3, minFrameGapMs: 140 });
  const r1 = tracker.recordReading("3017620422003", "EAN_13", 1000, "sameSig");
  const r2 = tracker.recordReading("3017620422003", "EAN_13", 1050, "sameSig"); // too soon + same sig
  const r3 = tracker.recordReading("3017620422003", "EAN_13", 1400, "sameSig"); // unchanged frame sig
  assert.equal(r1.matchCount, 1);
  assert.equal(r2.matchCount, 1);
  assert.equal(r3.matchCount, 1);
  assert.equal(r3.state, "DETECTED");
});

test("accepts EAN-13 only after 3 consistent independent frames", () => {
  const tracker = new BarcodeStabilityTracker({ requiredMatches: 3, minFrameGapMs: 140 });
  assert.equal(tracker.recordReading("3017620422003", "EAN_13", 1000, "s1").state, "DETECTED");
  assert.equal(tracker.recordReading("3017620422003", "EAN_13", 1200, "s2").state, "DETECTED");
  const r3 = tracker.recordReading("3017620422003", "EAN_13", 1400, "s3");
  assert.equal(r3.state, "VALID");
  assert.equal(r3.barcode, "3017620422003");
  assert.equal(r3.statusMessage, STATUS_MESSAGES.VALID);
});

test("flags UNCERTAIN when inconsistent / multiple barcodes appear in frame window", () => {
  const tracker = new BarcodeStabilityTracker({ requiredMatches: 3 });
  tracker.recordReading("3017620422003", "EAN_13", 1000, "s1");
  const r2 = tracker.recordReading("5901234123457", "EAN_13", 1200, "s2");
  assert.equal(r2.state, "UNCERTAIN");
  assert.equal(r2.statusMessage, STATUS_MESSAGES.UNCERTAIN);
  assert.deepEqual(r2.conflictingBarcodes, ["3017620422003", "5901234123457"]);
});

test("assessFrameQuality rejects uniform blurry frame and dark frame", () => {
  const width = 40;
  const height = 20;
  // Uniform gray (zero edge variance -> blurry)
  const flatGray = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < flatGray.length; i += 4) {
    flatGray[i] = 128;
    flatGray[i + 1] = 128;
    flatGray[i + 2] = 128;
    flatGray[i + 3] = 255;
  }
  const blurry = assessFrameQuality(flatGray, width, height);
  assert.equal(blurry.acceptable, false);
  assert.equal(blurry.issue, "BLURRY");

  // Very dark frame
  const dark = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < dark.length; i += 4) {
    dark[i] = 10;
    dark[i + 1] = 10;
    dark[i + 2] = 10;
    dark[i + 3] = 255;
  }
  const tooDark = assessFrameQuality(dark, width, height);
  assert.equal(tooDark.acceptable, false);
  assert.equal(tooDark.issue, "TOO_DARK");
});

test("classifyLookupError distinguishes invalid barcode, network, and server errors", () => {
  assert.equal(classifyLookupError(new Error("bad"), 400, "INVALID_BARCODE"), "INVALID_BARCODE");
  assert.equal(classifyLookupError(new TypeError("Failed to fetch")), "NETWORK_ERROR");
  assert.equal(classifyLookupError(new Error("boom"), 500), "SERVER_ERROR");
  assert.equal(classifyLookupError(new Error("missing"), 404), "NOT_FOUND");
});

test("ROI selector accepts one barcode inside scanning box and rejects background barcode outside", () => {
  const res = selectBarcodeCandidate(
    [
      { barcode: "3017620422003", format: "EAN_13", boundingBox: makeBox(0.25, 0.40, 0.65, 0.58) },
      { barcode: "5901234123457", format: "EAN_13", boundingBox: makeBox(0.05, 0.05, 0.30, 0.20) },
    ],
    TEST_ROI
  );
  assert.equal(res.status, "SELECTED");
  assert.equal(res.selected?.barcode, "3017620422003");
  const bg = res.evaluated.find((c) => c.barcode === "5901234123457");
  assert.equal(bg?.roiPlacement, "OUTSIDE");
  assert.equal(bg?.rejectionReason, "OUTSIDE_ROI");
});

test("ROI selector rejects single barcode outside the scanning region", () => {
  const res = selectBarcodeCandidate(
    [{ barcode: "5901234123457", format: "EAN_13", boundingBox: makeBox(0.02, 0.02, 0.25, 0.18) }],
    TEST_ROI
  );
  assert.equal(res.status, "NO_CANDIDATE_IN_ROI");
  assert.equal(res.selected, null);
});

test("ROI selector prefers fully inside barcode over partially protruding one", () => {
  const res = selectBarcodeCandidate(
    [
      { barcode: "3017620422003", format: "EAN_13", boundingBox: makeBox(0.30, 0.40, 0.70, 0.58) },
      { barcode: "5901234123457", format: "EAN_13", boundingBox: makeBox(0.10, 0.22, 0.40, 0.48) },
    ],
    TEST_ROI
  );
  assert.equal(res.status, "SELECTED");
  assert.equal(res.selected?.barcode, "3017620422003");
  const partial = res.evaluated.find((c) => c.barcode === "5901234123457");
  assert.equal(partial?.roiPlacement, "CENTER_INSIDE");
  assert.equal(partial?.rejectionReason, "PARTIALLY_OUTSIDE_ROI");
});

test("ROI selector returns MULTIPLE_IN_ROI when two valid barcodes are both inside box (never guesses)", () => {
  const res = selectBarcodeCandidate(
    [
      { barcode: "8901063142657", format: "EAN_13", boundingBox: makeBox(0.20, 0.36, 0.50, 0.52) },
      { barcode: "8901063021617", format: "EAN_13", boundingBox: makeBox(0.52, 0.36, 0.82, 0.52) },
    ],
    TEST_ROI
  );
  assert.equal(res.status, "MULTIPLE_IN_ROI");
  assert.equal(res.selected, null);
  assert.equal(
    res.message,
    "Multiple barcodes detected. Keep only the intended barcode inside the frame."
  );
});

test("ROI selector filters out invalid checksum readings and keeps valid one", () => {
  const res = selectBarcodeCandidate(
    [
      { barcode: "3017620422004", format: "EAN_13", boundingBox: makeBox(0.25, 0.40, 0.65, 0.58) },
      { barcode: "3017620422003", format: "EAN_13", boundingBox: makeBox(0.25, 0.40, 0.65, 0.58) },
    ],
    TEST_ROI
  );
  assert.equal(res.status, "SELECTED");
  assert.equal(res.selected?.barcode, "3017620422003");
});

test("object-cover coordinate mapping aligns mirrored front camera accurately", () => {
  // 4:3 video displayed in 16:9 container (top/bottom cropped)
  const crop = computeVisibleRoiInVideo(1280, 960, 1280, 720, TEST_ROI, true);
  // Center point of the crop canvas must map right back to overlay center (~0.5, 0.5)
  const box = mapPointsToOverlayBox(
    [{ x: 50, y: 50 }],
    crop,
    100,
    100,
    1280,
    true
  );
  assert.ok(Math.abs(box.centerX - 0.5) < 0.01);
  assert.ok(Math.abs(box.centerY - 0.5) < 0.01);
  assert.equal(classifyBoxInRoi(box, TEST_ROI), "FULLY_INSIDE");
});

test("stability tracker resets after consecutive misses (barcode moved out of ROI)", () => {
  const tracker = new BarcodeStabilityTracker({ requiredMatches: 3, minFrameGapMs: 140 });
  assert.equal(tracker.recordReading("3017620422003", "EAN_13", 1000, "s1").matchCount, 1);
  assert.equal(tracker.recordReading("3017620422003", "EAN_13", 1200, "s2").matchCount, 2);
  // Simulate barcode disappearing for 4 frames
  tracker.recordMiss();
  tracker.recordMiss();
  tracker.recordMiss();
  tracker.recordMiss();
  const after = tracker.recordReading("3017620422003", "EAN_13", 2000, "s3");
  assert.equal(after.matchCount, 1);
  assert.equal(after.state, "DETECTED");
});
