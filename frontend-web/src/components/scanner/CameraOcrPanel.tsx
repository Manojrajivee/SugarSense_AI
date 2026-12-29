import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Upload,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import { scanService } from "../../services/scan.service";
import type { ParseOcrResponse } from "../../types/api";

const SAMPLE_FSSAI_LABEL = `Nutrition Information (Per 100 g)
Serving Size: 30 g
Energy: 465 kcal
Protein: 6.5 g
Carbohydrates: 69.2 g
Total Sugars: 24.0 g
Added Sugars: 18.5 g
Total Fat: 18.0 g`;

function nullableString(val: number | null | undefined): string {
  return val === null || val === undefined ? "" : String(val);
}

function toNullableNumber(val: string): number | null {
  const trimmed = val.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export function CameraOcrPanel() {
  const { t } = usePreferences();
  const navigate = useNavigate();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [rawText, setRawText] = useState("");
  const [parsed, setParsed] = useState<ParseOcrResponse | null>(null);

  const [productName, setProductName] = useState("");
  const [brand, setBrand] = useState("");
  const [basisQty, setBasisQty] = useState("100");
  const [basisUnit, setBasisUnit] = useState("g");
  const [servingSize, setServingSize] = useState("");
  const [servingUnit, setServingUnit] = useState("g");
  const [energyKcal, setEnergyKcal] = useState("");
  const [totalSugar, setTotalSugar] = useState("");
  const [addedSugar, setAddedSugar] = useState("");
  const [freeSugar, setFreeSugar] = useState("");
  const [carbs, setCarbs] = useState("");
  const [protein, setProtein] = useState("");
  const [fat, setFat] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  async function handleOpenCamera() {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(t.scanner.cameraDenied);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setCameraError(t.scanner.cameraDenied);
    }
  }

  async function handleParse(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!rawText.trim()) return;
    setBusy(true);
    try {
      const res = await scanService.parseOcr(rawText);
      if (res.data) {
        const ext = res.data.extracted;
        setParsed(res.data);
        setBasisQty(String(ext.basisQuantity ?? 100));
        setBasisUnit(ext.basisUnit ?? "g");
        setServingSize(nullableString(ext.servingSize));
        setServingUnit(ext.servingUnit ?? "g");
        setEnergyKcal(nullableString(ext.energyKcal));
        setTotalSugar(nullableString(ext.totalSugarG));
        setAddedSugar(nullableString(ext.addedSugarG));
        setFreeSugar(nullableString(ext.freeSugarG));
        setCarbs(nullableString(ext.carbohydratesG));
        setProtein(nullableString(ext.proteinG));
        setFat(nullableString(ext.fatG));
      }
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirm(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!productName.trim()) return;
    setBusy(true);
    try {
      const res = await scanService.confirmOcr({
        scanId: parsed?.scanId ?? null,
        barcode: null,
        productName: productName.trim(),
        brand: brand.trim() || null,
        basisQuantity: Number(basisQty) > 0 ? Number(basisQty) : 100,
        basisUnit: basisUnit || "g",
        servingSize: toNullableNumber(servingSize),
        servingUnit: servingSize.trim() ? servingUnit : null,
        energyKcal: toNullableNumber(energyKcal),
        totalSugarG: toNullableNumber(totalSugar),
        addedSugarG: toNullableNumber(addedSugar),
        freeSugarG: toNullableNumber(freeSugar),
        proteinG: toNullableNumber(protein),
        carbohydratesG: toNullableNumber(carbs),
        fatG: toNullableNumber(fat),
      });
      if (res.data?.product?.id) {
        navigate(`/foods/${res.data.product.id}`);
      }
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="easy-border rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap gap-3">
          {cameraActive ? (
            <button
              type="button"
              onClick={stopCamera}
              className="tap-target inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              {t.scanner.stopCamera}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleOpenCamera()}
              className="tap-target inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              {t.scanner.startCamera}
            </button>
          )}

          <label className="tap-target inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{t.scanner.uploadPhoto}</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setPhotoPreview(URL.createObjectURL(file));
                }
              }}
            />
          </label>

          <button
            type="button"
            onClick={() => setRawText(SAMPLE_FSSAI_LABEL)}
            className="tap-target rounded-xl border border-dashed border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {t.scanner.loadSampleLabel}
          </button>
        </div>

        {cameraError && (
          <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
            {cameraError}
          </p>
        )}

        {cameraActive && (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="mt-4 max-h-72 w-full rounded-2xl border border-slate-200 bg-black object-cover dark:border-slate-800"
          />
        )}

        {photoPreview && (
          <img
            src={photoPreview}
            alt="Uploaded nutrition label preview"
            className="mt-4 max-h-64 rounded-2xl border border-slate-200 object-contain dark:border-slate-800"
          />
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleParse(e)} className="mt-5 space-y-3">
          <label
            htmlFor="ocr-text-area"
            className="block text-sm font-semibold text-slate-800 dark:text-slate-100"
          >
            {t.scanner.ocrTextLabel}
          </label>
          <textarea
            id="ocr-text-area"
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={t.scanner.ocrTextPlaceholder}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
          <button
            type="submit"
            disabled={busy || !rawText.trim()}
            className="tap-target rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
          >
            {t.scanner.extractButton}
          </button>
        </form>
      </div>

      {parsed && (
        <form
          onSubmit={(e) => void handleConfirm(e)}
          className="easy-border space-y-5 rounded-3xl border border-teal-200 bg-white p-6 shadow-sm dark:border-teal-900 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
              <CheckCircle2 className="h-5 w-5 text-teal-600" aria-hidden="true" />
              {t.scanner.verifyTitle}
            </h2>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {Math.round(parsed.extracted.confidenceScore * 100)}%
            </span>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400">
            {t.scanner.verifyHint} · {t.scanner.noAutoLog}
          </p>

          {parsed.extracted.warnings.length > 0 && (
            <ul className="space-y-1.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-medium text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              {parsed.extracted.warnings.map((w) => (
                <li key={w} className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="vf-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.scanner.productNameLabel}
              </label>
              <input
                id="vf-name"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                className="tap-target mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="vf-brand" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.scanner.brandLabel}
              </label>
              <input
                id="vf-brand"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="tap-target mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              [t.scanner.fields.energy, energyKcal, setEnergyKcal],
              [t.scanner.fields.totalSugar, totalSugar, setTotalSugar],
              [t.scanner.fields.addedSugar, addedSugar, setAddedSugar],
              [t.scanner.fields.freeSugar, freeSugar, setFreeSugar],
              [t.scanner.fields.carbs, carbs, setCarbs],
              [t.scanner.fields.protein, protein, setProtein],
              [t.scanner.fields.fat, fat, setFat],
            ].map(([label, val, setter]) => (
              <div key={label as string}>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  {label as string}
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={t.scanner.unknown}
                  value={val as string}
                  onChange={(e) =>
                    (setter as (v: string) => void)(e.target.value)
                  }
                  className="tap-target mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={busy || !productName.trim()}
            className="tap-target w-full rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
          >
            {busy ? t.scanner.saving : t.scanner.confirmSaveButton}
          </button>
        </form>
      )}
    </div>
  );
}
