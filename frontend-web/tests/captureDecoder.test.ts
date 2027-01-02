import test from "node:test";
import assert from "node:assert/strict";
import {
  decodeFromLuminance,
  detectActiveImageBounds,
  otsuThresholdLuminance,
  sharpenLuminance,
  stretchContrastLuminance,
} from "../src/utils/captureDecoder.ts";

const L_CODE = [
  "0001101", "0011001", "0010011", "0111101", "0100011",
  "0110001", "0101111", "0111011", "0110111", "0001011",
];
const G_CODE = [
  "0100111", "0110011", "0011011", "0100001", "0011101",
  "0111001", "0000101", "0010001", "0001001", "0010111",
];
const R_CODE = [
  "1110010", "1100110", "1101100", "1000010", "1011100",
  "1001110", "1010000", "1000100", "1001000", "1110100",
];
const PARITY = [
  "LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG",
  "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL",
];

function renderEan13Luminance(
  digits: string,
  options?: {
    modulePx?: number;
    bg?: number;
    fg?: number;
    height?: number;
    quietModules?: number;
    glareStrength?: number;
  }
): { lum: Uint8ClampedArray; width: number; height: number } {
  const modulePx = options?.modulePx ?? 3;
  const bg = options?.bg ?? 245;
  const fg = options?.fg ?? 15;
  const height = options?.height ?? 100;
  const quiet = options?.quietModules ?? 12;
  const glare = options?.glareStrength ?? 0;

  const first = Number(digits[0]);
  const parity = PARITY[first];
  let bits = "0".repeat(quiet) + "101";
  for (let i = 1; i <= 6; i++) {
    const d = Number(digits[i]);
    bits += parity[i - 1] === "L" ? L_CODE[d] : G_CODE[d];
  }
  bits += "01010";
  for (let i = 7; i <= 12; i++) bits += R_CODE[Number(digits[i])];
  bits += "101" + "0".repeat(quiet);

  const width = bits.length * modulePx;
  const lum = new Uint8ClampedArray(width * height);
  for (let x = 0; x < bits.length; x++) {
    const val = bits[x] === "1" ? fg : bg;
    for (let dx = 0; dx < modulePx; dx++) {
      const px = x * modulePx + dx;
      const glareBoost = glare > 0 ? Math.round(glare * (px / width)) : 0;
      for (let y = 0; y < height; y++) {
        const base = y < 10 || y >= height - 10 ? bg : val;
        lum[y * width + px] = Math.min(255, base + glareBoost);
      }
    }
  }
  return { lum, width, height };
}

function rotate180(lum: Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(lum.length);
  for (let i = 0; i < lum.length; i++) out[i] = lum[lum.length - 1 - i];
  return out;
}

test("decodes sharp EAN-13 fixture (8901063142657)", () => {
  const img = renderEan13Luminance("8901063142657", { modulePx: 3 });
  const res = decodeFromLuminance(img.lum, img.width, img.height, true);
  assert.ok(res);
  assert.equal(res.valid, true);
  assert.equal(res.format, "EAN_13");
  assert.equal(res.barcode, "8901063142657");
});

test("decodes real KitKat Delights dark EAN-13 (8901058014341) from sharp pixels", () => {
  const img = renderEan13Luminance("8901058014341", { modulePx: 3 });
  const res = decodeFromLuminance(img.lum, img.width, img.height, true);
  assert.ok(res);
  assert.equal(res.barcode, "8901058014341");
});

test("decodes low-light glossy EAN-13 via contrast stretch + Otsu thresholding", () => {
  const img = renderEan13Luminance("8901058014341", { modulePx: 2, bg: 110, fg: 45 });
  const otsu = otsuThresholdLuminance(stretchContrastLuminance(img.lum));
  const res = decodeFromLuminance(otsu, img.width, img.height, true);
  assert.ok(res);
  assert.equal(res.barcode, "8901058014341");
});

test("decodes glare-gradient EAN-13 via sharpen + Otsu", () => {
  const img = renderEan13Luminance("8901063142657", { modulePx: 3, bg: 195, fg: 35, glareStrength: 50 });
  const enhanced = otsuThresholdLuminance(
    sharpenLuminance(stretchContrastLuminance(img.lum), img.width, img.height)
  );
  const res = decodeFromLuminance(enhanced, img.width, img.height, true);
  assert.ok(res);
  assert.equal(res.barcode, "8901063142657");
});

test("decodes upside-down (180° rotated) EAN-13", () => {
  const img = renderEan13Luminance("8901063142657", { modulePx: 3 });
  const flipped = rotate180(img.lum);
  const res = decodeFromLuminance(flipped, img.width, img.height, true);
  assert.ok(res);
  assert.equal(res.barcode, "8901063142657");
});

test("decodes real Nutella EAN-13 (3017620422003) from thin 2px module bars", () => {
  const img = renderEan13Luminance("3017620422003", { modulePx: 2 });
  const res = decodeFromLuminance(img.lum, img.width, img.height, true);
  assert.ok(res);
  assert.equal(res.barcode, "3017620422003");
});

test("detectActiveImageBounds trims black letterbox side borders accurately", () => {
  const width = 200;
  const height = 100;
  const lum = new Uint8ClampedArray(width * height).fill(0);
  // Active white camera region from x=40..159, y=10..89
  for (let y = 10; y < 90; y++) {
    for (let x = 40; x < 160; x++) {
      lum[y * width + x] = 180;
    }
  }
  const bounds = detectActiveImageBounds(lum, width, height);
  assert.equal(bounds.x, 40);
  assert.equal(bounds.y, 10);
  assert.equal(bounds.width, 120);
  assert.equal(bounds.height, 80);
});

test("returns null for blank / uniform blurry non-barcode frame", () => {
  const width = 200;
  const height = 80;
  const blank = new Uint8ClampedArray(width * height).fill(200);
  assert.equal(decodeFromLuminance(blank, width, height, true), null);
});
