import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Loader2,
  RefreshCw,
  ScanBarcode,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { usePreferences } from "../../contexts/PreferencesContext";
import {
  validateBarcode,
  type BarcodeValidationResult,
  type SupportedBarcodeFormat,
} from "../../utils/barcodeValidator";

export interface BarcodeConfirmationCardProps {
  detectedBarcode: string;
  detectedFormat: SupportedBarcodeFormat | "UNSUPPORTED";
  matchCount: number;
  initialValidation: BarcodeValidationResult;
  mode: "AWAITING_CONFIRMATION" | "EDITING_BARCODE" | "LOOKING_UP_PRODUCT";
  onModeChange: (next: "AWAITING_CONFIRMATION" | "EDITING_BARCODE") => void;
  onConfirm: (confirmedBarcode: string, format: SupportedBarcodeFormat) => void;
  onScanAgain: () => void;
}

export function BarcodeConfirmationCard({
  detectedBarcode,
  detectedFormat,
  matchCount,
  initialValidation,
  mode,
  onModeChange,
  onConfirm,
  onScanAgain,
}: BarcodeConfirmationCardProps) {
  const { t } = usePreferences();
  const c = t.scanner.barcodeConfirm;

  const [editedValue, setEditedValue] = useState(detectedBarcode);
  const [editValidation, setEditValidation] =
    useState<BarcodeValidationResult | null>(null);

  useEffect(() => {
    setEditedValue(detectedBarcode);
    setEditValidation(null);
  }, [detectedBarcode]);

  const isLookingUp = mode === "LOOKING_UP_PRODUCT";
  const isEditing = mode === "EDITING_BARCODE";

  const activeValidation = isEditing ? editValidation : initialValidation;
  const activeFormat =
    activeValidation?.format && activeValidation.format !== "UNSUPPORTED"
      ? activeValidation.format
      : detectedFormat;

  function handleValidateEdited() {
    const res = validateBarcode(editedValue);
    setEditValidation(res);
  }

  function handleConfirmAction() {
    if (isLookingUp) return;

    if (isEditing) {
      const checked = editValidation ?? validateBarcode(editedValue);
      setEditValidation(checked);
      if (!checked.valid || checked.format === "UNSUPPORTED") {
        return;
      }
      onConfirm(checked.barcode, checked.format);
      return;
    }

    // Re-validate detected barcode before sending to lookup.
    const recheck = validateBarcode(detectedBarcode, detectedFormat);
    if (!recheck.valid || recheck.format === "UNSUPPORTED") {
      onModeChange("EDITING_BARCODE");
      setEditValidation(recheck);
      return;
    }
    onConfirm(recheck.barcode, recheck.format);
  }

  const canConfirmCorrected =
    Boolean(editValidation?.valid) &&
    editValidation?.format !== "UNSUPPORTED" &&
    editValidation?.barcode === editedValue.trim().replace(/\s+/g, "");

  return (
    <section
      role="region"
      aria-labelledby="barcode-confirm-heading"
      className="easy-border mx-auto w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm transition-all sm:p-8 dark:border-slate-800 dark:bg-slate-900"
    >
      <p className="text-xs font-bold uppercase tracking-widest text-teal-700 dark:text-teal-400">
        {c.eyebrow}
      </p>

      <div className="mx-auto mt-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
        <ScanBarcode className="h-8 w-8" aria-hidden="true" />
      </div>

      <h2
        id="barcode-confirm-heading"
        className="mt-4 text-xl font-bold text-slate-900 sm:text-2xl dark:text-white"
      >
        {c.detectedHeading}
      </h2>

      {!isEditing ? (
        <>
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 dark:border-slate-700 dark:bg-slate-950">
            <p
              data-testid="detected-barcode-value"
              className="font-mono text-3xl font-extrabold tracking-widest text-slate-900 sm:text-4xl dark:text-white"
            >
              {detectedBarcode}
            </p>
            <p className="mt-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              {activeFormat}
              {matchCount > 0 ? ` · ${matchCount} ${c.framesVerified}` : ""}
            </p>
          </div>

          <div className="mt-4 flex justify-center">
            {initialValidation.valid ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                {c.checksumVerified}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3.5 py-1.5 text-xs font-semibold text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                {c.validationFailed}
              </span>
            )}
          </div>

          <p className="mt-4 text-sm font-medium text-slate-700 dark:text-slate-300">
            {c.question}
          </p>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              disabled={isLookingUp || !initialValidation.valid}
              onClick={handleConfirmAction}
              className="tap-target inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLookingUp ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  {c.lookingUp}
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {c.confirmButton}
                </>
              )}
            </button>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={isLookingUp}
                onClick={onScanAgain}
                className="tap-target inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                {c.scanAgainButton}
              </button>
              <button
                type="button"
                disabled={isLookingUp}
                onClick={() => {
                  setEditedValue(detectedBarcode);
                  setEditValidation(null);
                  onModeChange("EDITING_BARCODE");
                }}
                className="tap-target inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                <Edit3 className="h-4 w-4" aria-hidden="true" />
                {c.correctNumberButton}
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="mt-5 space-y-4 text-left">
          <div className="space-y-1.5">
            <label
              htmlFor="correct-barcode-input"
              className="block text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300"
            >
              {c.editLabel}
            </label>
            <input
              id="correct-barcode-input"
              type="text"
              inputMode="numeric"
              value={editedValue}
              onChange={(e) => {
                setEditedValue(e.target.value);
                setEditValidation(null);
              }}
              className="tap-target w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center font-mono text-2xl font-bold tracking-widest text-slate-900 focus-visible:border-teal-600 focus-visible:outline-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {c.editHint}
            </p>
          </div>

          {editValidation && (
            <div
              role={editValidation.valid ? "status" : "alert"}
              className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                editValidation.valid
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
              }`}
            >
              {editValidation.valid ? (
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>
                {editValidation.valid
                  ? `${c.checksumVerified} (${editValidation.format})`
                  : `${c.validationFailed}: ${editValidation.reason ?? c.invalidBarcode}`}
              </span>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleValidateEdited}
              className="tap-target w-full rounded-xl border border-teal-600 bg-teal-50 px-4 py-2.5 text-sm font-bold text-teal-800 transition hover:bg-teal-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-teal-500 dark:bg-teal-950/50 dark:text-teal-200"
            >
              {c.validateButton}
            </button>

            <button
              type="button"
              disabled={!canConfirmCorrected || isLookingUp}
              onClick={handleConfirmAction}
              className="tap-target inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {c.confirmCorrectedButton}
            </button>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={onScanAgain}
                className="tap-target inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                {c.scanAgainButton}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditedValue(detectedBarcode);
                  setEditValidation(null);
                  onModeChange("AWAITING_CONFIRMATION");
                }}
                className="tap-target rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {c.cancelEditButton}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
