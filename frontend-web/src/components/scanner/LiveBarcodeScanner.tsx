import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  Crop,
  Flashlight,
  FlashlightOff,
  Loader2,
  RefreshCw,
  Zap,
} from "lucide-react";
import { usePreferences } from "../../contexts/PreferencesContext";
import {
  BarcodeStabilityTracker,
  assessFrameQuality,
  computeVisibleRoiInVideo,
  mapPointsToOverlayBox,
  selectBarcodeCandidate,
  type NormalizedRect,
  type RawBarcodeCandidate,
  type SupportedBarcodeFormat,
} from "../../utils/barcodeValidator";
import {
  decodeCapturedImageAsync,
  decodeLiveFrameWithPoints,
  type CaptureDecodeDiagnostics,
  type CapturedCandidate,
} from "../../utils/captureDecoder";

type ScanMode = "auto" | "capture";

interface LiveBarcodeScannerProps {
  onVerifiedBarcode: (barcode: string, format: SupportedBarcodeFormat) => void;
  onFocusManual?: () => void;
  paused?: boolean;
  restartSignal?: number;
}

const ROI_OVERLAY: NormalizedRect = {
  x: 0.14,
  y: 0.30,
  width: 0.72,
  height: 0.40,
};

const ANALYSIS_OVERLAY: NormalizedRect = {
  x: 0.05,
  y: 0.18,
  width: 0.90,
  height: 0.64,
};

interface ExtendedTrackCapabilities extends MediaTrackCapabilities {
  torch?: boolean;
  focusMode?: string[];
}

interface ExtendedMediaTrackConstraintSet extends MediaTrackConstraintSet {
  torch?: boolean;
  focusMode?: string;
}

export function LiveBarcodeScanner({
  onVerifiedBarcode,
  onFocusManual,
  paused = false,
  restartSignal = 0,
}: LiveBarcodeScannerProps) {
  const { t, easyMode } = usePreferences();
  const c = t.scanner.barcodeConfirm;

  // Make Capture & Scan prominent / default in Easy Mode for elderly users.
  const [mode, setMode] = useState<ScanMode>(easyMode ? "capture" : "auto");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const analysisCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const capturedCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStreamRef = useRef<MediaStream | null>(null);
  const loopTimerRef = useRef<number | null>(null);
  const troubleTimerRef = useRef<number | null>(null);
  const processingRef = useRef(false);
  const completedRef = useRef(false);
  const onVerifiedRef = useRef(onVerifiedBarcode);

  const trackerRef = useRef(
    new BarcodeStabilityTracker({
      requiredMatches: 2,
      ean8RequiredMatches: 3,
      windowMs: 1800,
      minFrameGapMs: 90,
    })
  );

  const [active, setActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [conflictMsg, setConflictMsg] = useState<string | null>(null);
  const [troubleHint, setTroubleHint] = useState(false);
  const [detectedFlash, setDetectedFlash] = useState(false);

  // Capture & Scan review state
  const [decodingCapture, setDecodingCapture] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [captureMessage, setCaptureMessage] = useState<string | null>(null);
  const [multiCandidates, setMultiCandidates] = useState<CapturedCandidate[]>([]);
  const [captureDiagnostics, setCaptureDiagnostics] =
    useState<CaptureDecodeDiagnostics | null>(null);
  const [showCropper, setShowCropper] = useState(false);
  const [cropRect, setCropRect] = useState<NormalizedRect>({
    x: 0.14,
    y: 0.25,
    width: 0.72,
    height: 0.50,
  });

  useEffect(() => {
    onVerifiedRef.current = onVerifiedBarcode;
  }, [onVerifiedBarcode]);

  useEffect(() => {
    if (easyMode) {
      setMode("capture");
    }
  }, [easyMode]);

  const stopTimers = useCallback(() => {
    if (loopTimerRef.current !== null) {
      window.clearInterval(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    if (troubleTimerRef.current !== null) {
      window.clearTimeout(troubleTimerRef.current);
      troubleTimerRef.current = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    stopTimers();
    if (activeStreamRef.current) {
      activeStreamRef.current.getTracks().forEach((track) => track.stop());
      activeStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setActive(false);
    setTorchOn(false);
    setTorchSupported(false);
    setTroubleHint(false);
  }, [stopTimers]);

  const processFrame = useCallback(() => {
    if (mode !== "auto" || processingRef.current || completedRef.current) return;
    const video = videoRef.current;
    if (
      !video ||
      video.readyState < 2 ||
      video.videoWidth === 0 ||
      video.videoHeight === 0
    ) {
      return;
    }

    processingRef.current = true;
    try {
      const containerW = video.clientWidth || video.videoWidth;
      const containerH = video.clientHeight || video.videoHeight;

      if (!analysisCanvasRef.current) {
        analysisCanvasRef.current = document.createElement("canvas");
      }

      const canvas = analysisCanvasRef.current;

      const roiInVideo = computeVisibleRoiInVideo(
        video.videoWidth,
        video.videoHeight,
        containerW,
        containerH,
        ANALYSIS_OVERLAY,
        false
      );

      const cw = Math.max(240, Math.round(roiInVideo.sw));
      const ch = Math.max(120, Math.round(roiInVideo.sh));
      canvas.width = cw;
      canvas.height = ch;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(
        video,
        roiInVideo.sx,
        roiInVideo.sy,
        roiInVideo.sw,
        roiInVideo.sh,
        0,
        0,
        cw,
        ch
      );

      const imgData = ctx.getImageData(0, 0, cw, ch);
      const quality = assessFrameQuality(imgData.data, cw, ch, {
        minSharpness: 40,
        minBrightness: 36,
        maxBrightness: 240,
      });
      if (!quality.acceptable) return;

      const primary = decodeLiveFrameWithPoints(canvas);
      if (!primary) {
        trackerRef.current.recordMiss();
        setConflictMsg(null);
        setDetectedFlash(false);
        return;
      }

      const rawCandidates: RawBarcodeCandidate[] = [
        {
          barcode: primary.text,
          format: primary.format,
          boundingBox: mapPointsToOverlayBox(
            primary.points,
            roiInVideo,
            cw,
            ch,
            video.videoWidth,
            false
          ),
        },
      ];

      const selection = selectBarcodeCandidate(rawCandidates, ROI_OVERLAY);
      if (selection.status === "MULTIPLE_IN_ROI") {
        const conflictCodes = selection.evaluated
          .filter((e) => e.rejectionReason === "MULTIPLE_VALID_IN_ROI")
          .map((e) => e.barcode);
        trackerRef.current.recordConflict(conflictCodes);
        setConflictMsg(c.uncertain);
        setDetectedFlash(false);
        return;
      }
      if (selection.status !== "SELECTED" || !selection.selected) {
        trackerRef.current.recordMiss();
        setDetectedFlash(false);
        return;
      }

      setConflictMsg(null);
      setDetectedFlash(true);

      const update = trackerRef.current.recordReading(
        selection.selected.barcode,
        selection.selected.format,
        performance.now(),
        quality.signature
      );

      if (
        update.state === "VALID" &&
        update.barcode &&
        update.format &&
        update.format !== "UNSUPPORTED"
      ) {
        completedRef.current = true;
        stopCamera();
        onVerifiedRef.current(update.barcode, update.format);
      }
    } finally {
      processingRef.current = false;
    }
  }, [c.uncertain, mode, stopCamera]);

  const startCamera = useCallback(async () => {
    setCameraError(null);
    setConflictMsg(null);
    setTroubleHint(false);
    setDetectedFlash(false);
    setCapturedUrl(null);
    setCaptureMessage(null);
    setMultiCandidates([]);
    setCaptureDiagnostics(null);
    setShowCropper(false);
    capturedCanvasRef.current = null;
    completedRef.current = false;
    trackerRef.current.reset();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        "Camera access is not available in this browser. Enter the barcode manually below."
      );
      return;
    }

    stopCamera();
    setStarting(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920, min: 640 },
          height: { ideal: 1080, min: 480 },
        },
        audio: false,
      });
      activeStreamRef.current = stream;

      const track = stream.getVideoTracks()[0];
      if (track && typeof track.getCapabilities === "function") {
        const caps = track.getCapabilities() as ExtendedTrackCapabilities;
        setTorchSupported(Boolean(caps.torch));
        if (caps.focusMode && caps.focusMode.includes("continuous")) {
          try {
            await track.applyConstraints({
              advanced: [
                { focusMode: "continuous" } as ExtendedMediaTrackConstraintSet,
              ],
            });
          } catch {
            // Unsupported on this camera
          }
        }
      }

      if (!videoRef.current) {
        stopCamera();
        return;
      }
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      setActive(true);
      if (mode === "auto") {
        loopTimerRef.current = window.setInterval(processFrame, 100);
        troubleTimerRef.current = window.setTimeout(() => {
          if (!completedRef.current) setTroubleHint(true);
        }, 8000);
      }
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setCameraError(t.scanner.cameraDenied);
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setCameraError(
          "No camera was detected on this device. Enter the barcode manually below."
        );
      } else {
        setCameraError(
          err instanceof Error
            ? err.message
            : "Could not start the camera barcode scanner."
        );
      }
      stopCamera();
    } finally {
      setStarting(false);
    }
  }, [mode, processFrame, stopCamera, t.scanner.cameraDenied]);

  // Switch between auto interval and manual capture cleanly without losing stream.
  useEffect(() => {
    stopTimers();
    if (active && mode === "auto" && !capturedUrl && !paused) {
      trackerRef.current.reset();
      loopTimerRef.current = window.setInterval(processFrame, 100);
      troubleTimerRef.current = window.setTimeout(() => {
        if (!completedRef.current) setTroubleHint(true);
      }, 8000);
    }
  }, [active, mode, capturedUrl, paused, processFrame, stopTimers]);

  const autoStartedRef = useRef(false);
  useEffect(() => {
    if (!paused && !autoStartedRef.current) {
      autoStartedRef.current = true;
      void startCamera();
    }
  }, [paused, startCamera]);

  const lastRestartRef = useRef(restartSignal);
  useEffect(() => {
    if (restartSignal !== lastRestartRef.current) {
      lastRestartRef.current = restartSignal;
      if (!paused) void startCamera();
    }
  }, [paused, restartSignal, startCamera]);

  useEffect(() => {
    if (paused && active) stopCamera();
  }, [paused, active, stopCamera]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const runDecodeOnCanvas = useCallback(
    (sourceCanvas: HTMLCanvasElement, region?: NormalizedRect) => {
      setDecodingCapture(true);
      setCaptureMessage(c.readingBarcode);
      setMultiCandidates([]);

      // Yield briefly to let React paint "Reading barcode..." without blocking the UI.
      window.setTimeout(() => {
        void (async () => {
          try {
            const result = await decodeCapturedImageAsync(sourceCanvas, region);
            if (import.meta.env.DEV) {
              setCaptureDiagnostics(result.diagnostics);
            }
            if (result.status === "FOUND_ONE" && result.candidate) {
              setCaptureMessage(c.productFoundShort);
              completedRef.current = true;
              onVerifiedRef.current(
                result.candidate.barcode,
                result.candidate.format
              );
            } else if (result.status === "MULTIPLE") {
              setMultiCandidates(result.candidates);
              setCaptureMessage(c.chooseBarcode);
            } else {
              setCaptureMessage(c.notClearRetry);
            }
          } finally {
            setDecodingCapture(false);
          }
        })();
      }, 16);
    },
    [c.chooseBarcode, c.notClearRetry, c.productFoundShort, c.readingBarcode]
  );

  function handleCaptureAndScan() {
    const video = videoRef.current;
    if (
      !video ||
      video.readyState < 2 ||
      video.videoWidth === 0 ||
      video.videoHeight === 0
    ) {
      return;
    }

    const fullCanvas = document.createElement("canvas");
    fullCanvas.width = video.videoWidth;
    fullCanvas.height = video.videoHeight;
    const ctx = fullCanvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, fullCanvas.width, fullCanvas.height);
    capturedCanvasRef.current = fullCanvas;
    setCapturedUrl(fullCanvas.toDataURL("image/jpeg", 0.94));
    setShowCropper(false);

    // Map visual ROI rectangle accurately onto the captured frame (accounting for object-cover).
    const containerW = video.clientWidth || video.videoWidth;
    const containerH = video.clientHeight || video.videoHeight;
    const mapped = computeVisibleRoiInVideo(
      video.videoWidth,
      video.videoHeight,
      containerW,
      containerH,
      ROI_OVERLAY,
      false
    );
    const alignedRoi: NormalizedRect = {
      x: mapped.sx / fullCanvas.width,
      y: mapped.sy / fullCanvas.height,
      width: mapped.sw / fullCanvas.width,
      height: mapped.sh / fullCanvas.height,
    };

    stopCamera();
    runDecodeOnCanvas(fullCanvas, alignedRoi);
  }

  function handleDecodeCropped() {
    if (!capturedCanvasRef.current) return;
    runDecodeOnCanvas(capturedCanvasRef.current, cropRect);
  }

  async function handleToggleTorch() {
    const track = activeStreamRef.current?.getVideoTracks()[0];
    if (!track || !torchSupported) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as ExtendedMediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Mode Switcher: Automatic Scan vs One-Tap Capture & Scan */}
      <div
        role="tablist"
        aria-label="Scanner mode"
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "capture"}
          onClick={() => setMode("capture")}
          className={`tap-target inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
            mode === "capture"
              ? "bg-teal-600 text-white shadow-sm"
              : "text-slate-700 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          <Camera className="h-4 w-4" aria-hidden="true" />
          {c.modeCapture}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "auto"}
          onClick={() => setMode("auto")}
          className={`tap-target inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition sm:text-sm ${
            mode === "auto"
              ? "bg-teal-600 text-white shadow-sm"
              : "text-slate-700 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          <Zap className="h-4 w-4" aria-hidden="true" />
          {c.modeAuto}
        </button>
      </div>

      {/* Captured Still Image Review Screen (when Capture & Scan fails or finds multiple) */}
      {capturedUrl ? (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
          <div className="flex justify-center overflow-hidden rounded-xl border border-slate-300 bg-slate-950 dark:border-slate-700">
            <div className="relative inline-block max-w-full">
              <img
                src={capturedUrl}
                alt="Captured barcode preview"
                className="block max-h-80 w-auto max-w-full"
              />
              {showCropper && (
                <div
                  className="pointer-events-none absolute border-2 border-yellow-400 shadow-[0_0_0_9999px_rgba(2,6,23,0.55)]"
                  style={{
                    left: `${cropRect.x * 100}%`,
                    top: `${cropRect.y * 100}%`,
                    width: `${cropRect.width * 100}%`,
                    height: `${cropRect.height * 100}%`,
                  }}
                />
              )}
            </div>
          </div>

          {captureMessage && (
            <div
              role={decodingCapture ? "status" : "alert"}
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${
                decodingCapture
                  ? "bg-teal-50 text-teal-900 dark:bg-teal-950/50 dark:text-teal-200"
                  : captureMessage === c.productFoundShort
                    ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"
                    : "bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
              }`}
            >
              {decodingCapture ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : captureMessage === c.productFoundShort ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : null}
              <span>{captureMessage}</span>
            </div>
          )}

          {multiCandidates.length > 1 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {multiCandidates.map((cand) => (
                <button
                  key={cand.barcode}
                  type="button"
                  onClick={() =>
                    onVerifiedRef.current(cand.barcode, cand.format)
                  }
                  className="tap-target rounded-xl border-2 border-teal-600 bg-white px-4 py-3 font-mono text-base font-bold text-slate-900 hover:bg-teal-50 dark:bg-slate-900 dark:text-white"
                >
                  {cand.barcode} ({cand.format})
                </button>
              ))}
            </div>
          )}

          {showCropper && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-700 dark:bg-slate-900">
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span>Left: {Math.round(cropRect.x * 100)}%</span>
                  <input
                    type="range"
                    min="0"
                    max="40"
                    value={Math.round(cropRect.x * 100)}
                    onChange={(e) => {
                      const x = Number(e.target.value) / 100;
                      setCropRect((r) => ({ ...r, x, width: Math.min(r.width, 1 - x) }));
                    }}
                    className="w-full"
                  />
                </label>
                <label className="space-y-1">
                  <span>Width: {Math.round(cropRect.width * 100)}%</span>
                  <input
                    type="range"
                    min="25"
                    max="100"
                    value={Math.round(cropRect.width * 100)}
                    onChange={(e) => {
                      const width = Math.min(1 - cropRect.x, Number(e.target.value) / 100);
                      setCropRect((r) => ({ ...r, width }));
                    }}
                    className="w-full"
                  />
                </label>
                <label className="space-y-1">
                  <span>Top: {Math.round(cropRect.y * 100)}%</span>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    value={Math.round(cropRect.y * 100)}
                    onChange={(e) => {
                      const y = Number(e.target.value) / 100;
                      setCropRect((r) => ({ ...r, y, height: Math.min(r.height, 1 - y) }));
                    }}
                    className="w-full"
                  />
                </label>
                <label className="space-y-1">
                  <span>Height: {Math.round(cropRect.height * 100)}%</span>
                  <input
                    type="range"
                    min="20"
                    max="100"
                    value={Math.round(cropRect.height * 100)}
                    onChange={(e) => {
                      const height = Math.min(1 - cropRect.y, Number(e.target.value) / 100);
                      setCropRect((r) => ({ ...r, height }));
                    }}
                    className="w-full"
                  />
                </label>
              </div>
              <button
                type="button"
                disabled={decodingCapture}
                onClick={handleDecodeCropped}
                className="tap-target w-full rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                {c.decodeCropped}
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={decodingCapture}
              onClick={() => void startCamera()}
              className="tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white hover:bg-teal-700"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              {c.tryAgain}
            </button>
            <button
              type="button"
              disabled={decodingCapture}
              onClick={() => setShowCropper((v) => !v)}
              className="tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <Crop className="h-4 w-4" aria-hidden="true" />
              {c.cropArea}
            </button>
            {onFocusManual && (
              <button
                type="button"
                onClick={onFocusManual}
                className="tap-target w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {c.cantScanManual}
              </button>
            )}
          </div>

          {import.meta.env.DEV && captureDiagnostics && (
            <details className="rounded-xl border border-slate-300 bg-slate-950 p-3 font-mono text-[11px] text-slate-200">
              <summary className="cursor-pointer font-bold text-teal-300">
                Dev Diagnostics · {captureDiagnostics.finalStatus} (
                {captureDiagnostics.attempts} attempts)
              </summary>
              <div className="mt-2 space-y-1">
                <p>
                  original={captureDiagnostics.originalWidth}x
                  {captureDiagnostics.originalHeight} · active=
                  {captureDiagnostics.trimmedRect.width}x
                  {captureDiagnostics.trimmedRect.height} (x=
                  {captureDiagnostics.trimmedRect.x}, y=
                  {captureDiagnostics.trimmedRect.y}) · crop=
                  {captureDiagnostics.cropWidth}x{captureDiagnostics.cropHeight}
                </p>
                <p>formats={captureDiagnostics.selectedFormats.join(",")}</p>
                <p>winningPass={captureDiagnostics.winningPass ?? "none"}</p>
                {captureDiagnostics.detectedValues.length > 0 && (
                  <p>
                    detected:{" "}
                    {captureDiagnostics.detectedValues
                      .map(
                        (d) =>
                          `${d.barcode}(${d.format},valid=${d.checksumValid},${d.pass})`
                      )
                      .join(" | ")}
                  </p>
                )}
                {captureDiagnostics.errors.length > 0 && (
                  <p className="text-amber-300">
                    errors: {captureDiagnostics.errors.join(" ; ")}
                  </p>
                )}
              </div>
            </details>
          )}
        </div>
      ) : (
        <>
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-300 bg-slate-950 sm:aspect-[16/9] dark:border-slate-700">
            {/* Unmirrored preview so printed barcodes and digits appear readable left-to-right */}
            <video
              ref={videoRef}
              className={`h-full w-full object-cover ${active ? "opacity-100" : "opacity-0"}`}
              muted
              playsInline
              autoPlay
            />

            {active && (
              <div className="pointer-events-none absolute inset-0">
                <div
                  className={`absolute rounded-2xl border-2 shadow-[0_0_0_9999px_rgba(2,6,23,0.52)] transition-colors ${
                    detectedFlash
                      ? "border-emerald-400"
                      : conflictMsg
                        ? "border-amber-400"
                        : "border-teal-400"
                  }`}
                  style={{
                    left: `${ROI_OVERLAY.x * 100}%`,
                    top: `${ROI_OVERLAY.y * 100}%`,
                    width: `${ROI_OVERLAY.width * 100}%`,
                    height: `${ROI_OVERLAY.height * 100}%`,
                  }}
                >
                  {mode === "auto" && (
                    <div className="absolute inset-x-4 top-1/2 h-0.5 -translate-y-1/2 bg-teal-300/90 animate-pulse" />
                  )}
                </div>

                <div className="absolute inset-x-4 bottom-3 flex justify-center">
                  <div className="rounded-xl bg-slate-900/90 px-4 py-2 text-center">
                    <p className="text-xs font-semibold text-white">
                      {conflictMsg ?? c.placeCompactBox}
                    </p>
                    {mode === "auto" && troubleHint && !conflictMsg && (
                      <p className="mt-0.5 text-[11px] text-amber-300">
                        {c.troubleScanning}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {!active && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-slate-200">
                <Camera className="h-10 w-10 text-teal-400" aria-hidden="true" />
                <p className="text-sm font-semibold">
                  {starting ? t.auth.working : c.placeCompactBox}
                </p>
                {!starting && (
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="tap-target inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    {t.scanner.startCamera}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Large Elderly-Friendly One-Tap CAPTURE & SCAN button (≥ 56px height) */}
          {active && mode === "capture" && (
            <button
              type="button"
              disabled={decodingCapture}
              onClick={handleCaptureAndScan}
              className="flex min-h-[58px] w-full items-center justify-center gap-3 rounded-2xl bg-teal-600 px-6 py-4 text-lg font-extrabold tracking-wide text-white shadow-md transition hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:opacity-60"
            >
              <Camera className="h-6 w-6" aria-hidden="true" />
              {c.captureAndScanBtn}
            </button>
          )}

          {active && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={stopCamera}
                className="tap-target inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <CameraOff className="h-4 w-4" aria-hidden="true" />
                {t.scanner.stopCamera}
              </button>
              {torchSupported && (
                <button
                  type="button"
                  onClick={() => void handleToggleTorch()}
                  className="tap-target inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {torchOn ? (
                    <>
                      <FlashlightOff
                        className="h-4 w-4 text-amber-500"
                        aria-hidden="true"
                      />
                      Flash Off
                    </>
                  ) : (
                    <>
                      <Flashlight className="h-4 w-4" aria-hidden="true" />
                      Flash On
                    </>
                  )}
                </button>
              )}
              {onFocusManual && (
                <button
                  type="button"
                  onClick={onFocusManual}
                  className="tap-target ml-auto text-xs font-semibold text-teal-700 underline dark:text-teal-400"
                >
                  {c.cantScanManual}
                </button>
              )}
            </div>
          )}
        </>
      )}

      {cameraError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <span>{cameraError}</span>
          <button
            type="button"
            onClick={() => void startCamera()}
            className="inline-flex shrink-0 items-center gap-1 font-bold underline"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {c.retryButton}
          </button>
        </div>
      )}
    </div>
  );
}
