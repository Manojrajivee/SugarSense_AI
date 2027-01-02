import { useEffect, useRef, useState } from "react";
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from "expo-camera";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { mobileAuthApi } from "../src/services/api";
import {
  BarcodeStabilityTracker,
  validateBarcode,
} from "../src/utils/barcodeValidator";

type ScanMode = "capture" | "auto";

/**
 * Dual-mode Android scanner for elderly accessibility & speed:
 * - Capture & Scan: one-tap steady capture button (>= 56px tall).
 * - Automatic Scan: continuous detection (2 frames EAN-13/UPC, 3 EAN-8).
 */
export default function ScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState<ScanMode>("capture");
  const [torch, setTorch] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [barcode, setBarcode] = useState("");
  const [statusMsg, setStatusMsg] = useState("Place the barcode inside the box.");
  const [result, setResult] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cameraRef = useRef<CameraView | null>(null);
  const lastSeenRef = useRef<{ code: string; type: string } | null>(null);
  const trackerRef = useRef(
    new BarcodeStabilityTracker({
      requiredMatches: 2,
      ean8RequiredMatches: 3,
      windowMs: 1800,
      minFrameGapMs: 90,
    })
  );
  const inFlightRef = useRef<string | null>(null);

  async function lookupCode(raw: string) {
    const check = validateBarcode(raw);
    if (!check.valid) {
      setErrorMsg("Barcode not clear. Please try again.");
      return;
    }
    if (inFlightRef.current === check.barcode) return;
    inFlightRef.current = check.barcode;

    setBarcode(check.barcode);
    setCameraActive(false);
    setBusy(true);
    setErrorMsg(null);
    setResult(null);
    setStatusMsg("Reading barcode...");

    try {
      const res = await mobileAuthApi.lookupBarcode(check.barcode);
      if (res.data?.resolutionStatus === "EXTERNAL_ERROR") {
        setErrorMsg("Product information is temporarily unavailable.");
      } else if (res.data?.product) {
        const p = res.data.product;
        const nf = p.nutrition;
        const total = nf?.totalSugarG != null ? `${nf.totalSugarG} g` : "Unknown";
        const added = nf?.addedSugarG != null ? `${nf.addedSugarG} g` : "Unknown";
        const free = nf?.freeSugarG != null ? `${nf.freeSugarG} g` : "Unknown";
        setStatusMsg("Product found!");
        setResult(
          `${p.productName}\nSource: ${p.verificationStatus}\nTotal Sugar: ${total}\nAdded Sugar: ${added}\nFree Sugar: ${free}\n\n(Scan only — never auto-logged.)`
        );
      } else {
        setErrorMsg("We couldn't find this product in our available food databases.");
      }
    } catch {
      setErrorMsg("Product information is temporarily unavailable.");
    } finally {
      inFlightRef.current = null;
      setBusy(false);
    }
  }

  async function startCamera() {
    if (!permission?.granted) {
      const next = await requestPermission();
      if (!next.granted) {
        setErrorMsg("Camera permission was denied. Enter the barcode manually below.");
        return;
      }
    }
    trackerRef.current.reset();
    lastSeenRef.current = null;
    setErrorMsg(null);
    setResult(null);
    setStatusMsg("Place the barcode inside the box.");
    setCameraActive(true);
  }

  useEffect(() => {
    void startCamera();
  }, []);

  function handleBarcodeScanned(event: BarcodeScanningResult) {
    if (!cameraActive || busy) return;
    const raw = event.data?.trim();
    if (!raw) return;

    // Cache latest valid read for instant one-tap Capture & Scan on Android.
    const check = validateBarcode(raw, event.type);
    if (check.valid && check.format !== "UNSUPPORTED") {
      lastSeenRef.current = { code: check.barcode, type: check.format };
    }

    if (mode !== "auto") return;

    const update = trackerRef.current.recordReading(raw, event.type, Date.now());
    if (update.state === "UNCERTAIN") {
      trackerRef.current.reset();
      setStatusMsg(
        "Multiple barcodes detected. Keep only the intended barcode inside the frame."
      );
      return;
    }
    if (update.state === "VALID" && update.barcode) {
      void lookupCode(update.barcode);
    }
  }

  async function handleCaptureAndScan() {
    setCapturing(true);
    setErrorMsg(null);
    setStatusMsg("Reading barcode...");
    try {
      if (lastSeenRef.current) {
        void lookupCode(lastSeenRef.current.code);
        return;
      }
      if (cameraRef.current) {
        await cameraRef.current.takePictureAsync({ quality: 0.7 });
      }
      setErrorMsg("Barcode not clear. Please try again or enter it manually.");
    } finally {
      setCapturing(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Scan Food Barcode</Text>

      <View style={styles.modeRow}>
        <Pressable
          style={[styles.modeBtn, mode === "capture" && styles.modeBtnActive]}
          onPress={() => setMode("capture")}
        >
          <Text style={[styles.modeText, mode === "capture" && styles.modeTextActive]}>
            Capture & Scan
          </Text>
        </Pressable>
        <Pressable
          style={[styles.modeBtn, mode === "auto" && styles.modeBtnActive]}
          onPress={() => setMode("auto")}
        >
          <Text style={[styles.modeText, mode === "auto" && styles.modeTextActive]}>
            Automatic Scan
          </Text>
        </Pressable>
      </View>

      {cameraActive ? (
        <>
          <View style={styles.cameraWrap}>
            <CameraView
              ref={cameraRef}
              style={styles.camera}
              facing="back"
              enableTorch={torch}
              barcodeScannerSettings={{
                barcodeTypes: ["ean13", "ean8", "upc_a", "upc_e"],
              }}
              onBarcodeScanned={handleBarcodeScanned}
            />
            <View style={styles.overlay} pointerEvents="none">
              <View style={styles.frame} />
              <View style={styles.statusPill}>
                <Text style={styles.statusPillText}>{statusMsg}</Text>
              </View>
            </View>
            <View style={styles.cameraActions}>
              <Pressable
                style={styles.secondaryBtn}
                onPress={() => setTorch((t) => !t)}
              >
                <Text style={styles.secondaryText}>
                  {torch ? "Flash Off" : "Flash On"}
                </Text>
              </Pressable>
              <Pressable
                style={styles.secondaryBtn}
                onPress={() => setCameraActive(false)}
              >
                <Text style={styles.secondaryText}>Close Camera</Text>
              </Pressable>
            </View>
          </View>

          {mode === "capture" && (
            <Pressable
              style={styles.captureBtn}
              disabled={capturing || busy}
              onPress={() => void handleCaptureAndScan()}
            >
              <Text style={styles.captureText}>
                {capturing ? "Reading barcode..." : "CAPTURE & SCAN"}
              </Text>
            </Pressable>
          )}
        </>
      ) : (
        <Pressable
          style={styles.captureBtn}
          disabled={busy}
          onPress={() => void startCamera()}
        >
          <Text style={styles.captureText}>Open Camera</Text>
        </Pressable>
      )}

      {busy && (
        <View style={styles.loadingRow}>
          <ActivityIndicator color="#0d9488" />
          <Text style={styles.loadingText}>Reading barcode...</Text>
        </View>
      )}

      {errorMsg && (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{errorMsg}</Text>
          <Pressable
            style={styles.outlineBtn}
            onPress={() => void startCamera()}
          >
            <Text style={styles.outlineText}>Try Again</Text>
          </Pressable>
        </View>
      )}

      {result && (
        <View style={styles.resultCard}>
          <Text style={styles.resultText}>{result}</Text>
        </View>
      )}

      <Text style={styles.manualHint}>Can't scan? Enter barcode manually.</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter barcode number"
        keyboardType="numeric"
        value={barcode}
        onChangeText={setBarcode}
      />
      <Pressable
        style={styles.outlineBtn}
        disabled={busy}
        onPress={() => void lookupCode(barcode)}
      >
        <Text style={styles.outlineText}>Look up barcode</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 20, gap: 12, backgroundColor: "#f8fafc" },
  title: { fontSize: 22, fontWeight: "700", color: "#0f172a" },
  modeRow: {
    flexDirection: "row",
    backgroundColor: "#e2e8f0",
    padding: 4,
    borderRadius: 14,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  modeBtnActive: { backgroundColor: "#0d9488" },
  modeText: { fontSize: 13, fontWeight: "700", color: "#334155" },
  modeTextActive: { color: "#ffffff" },
  cameraWrap: {
    height: 290,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#020617",
  },
  camera: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  frame: {
    width: 240,
    height: 115,
    borderWidth: 2,
    borderColor: "#2dd4bf",
    borderRadius: 16,
  },
  statusPill: {
    backgroundColor: "rgba(15,23,42,0.88)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    maxWidth: 280,
  },
  statusPillText: {
    color: "#ffffff",
    fontWeight: "600",
    fontSize: 12,
    textAlign: "center",
  },
  cameraActions: {
    position: "absolute",
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  secondaryBtn: {
    backgroundColor: "rgba(15,23,42,0.85)",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    minHeight: 44,
    justifyContent: "center",
  },
  secondaryText: { color: "#ffffff", fontWeight: "600", fontSize: 13 },
  captureBtn: {
    backgroundColor: "#0d9488",
    minHeight: 58,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
  },
  captureText: { color: "#ffffff", fontSize: 17, fontWeight: "800", letterSpacing: 0.8 },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: 8 },
  loadingText: { color: "#0f766e", fontWeight: "600", fontSize: 14 },
  errorCard: {
    backgroundColor: "#fff1f2",
    borderWidth: 1,
    borderColor: "#fda4af",
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  errorText: { color: "#9f1239", fontSize: 13, fontWeight: "600" },
  manualHint: { fontSize: 13, fontWeight: "600", color: "#334155", marginTop: 4 },
  input: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 48,
  },
  outlineBtn: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#0d9488",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    minHeight: 48,
    justifyContent: "center",
  },
  outlineText: { color: "#0f766e", fontWeight: "700" },
  resultCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  resultText: { fontSize: 14, color: "#0f172a", lineHeight: 22 },
});
