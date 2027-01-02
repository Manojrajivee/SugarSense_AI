import { useCallback, useRef, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Barcode,
  Camera,
  CircleHelp,
  Loader2,
  RefreshCw,
  Search,
  WifiOff,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { CameraOcrPanel } from "../../components/scanner/CameraOcrPanel";
import { LiveBarcodeScanner } from "../../components/scanner/LiveBarcodeScanner";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import { foodService } from "../../services/food.service";
import type { BarcodeLookupResponse, FoodProductView } from "../../types/api";
import {
  classifyLookupError,
  validateBarcode,
  type LookupErrorKind,
} from "../../utils/barcodeValidator";

export function ScannerPage() {
  const { t } = usePreferences();
  const c = t.scanner.barcodeConfirm;
  const navigate = useNavigate();

  const [tab, setTab] = useState<"barcode" | "ocr">("barcode");
  const [restartSignal, setRestartSignal] = useState(0);

  const [barcode, setBarcode] = useState("");
  const [lastAttemptedBarcode, setLastAttemptedBarcode] = useState<string | null>(
    null
  );
  const [lookupResult, setLookupResult] =
    useState<BarcodeLookupResponse | null>(null);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<FoodProductView[] | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<LookupErrorKind | null>(null);
  const [busy, setBusy] = useState(false);

  const inFlightBarcodeRef = useRef<string | null>(null);
  const manualInputRef = useRef<HTMLInputElement | null>(null);

  const performLookup = useCallback(
    async (rawCode: string) => {
      const check = validateBarcode(rawCode);
      if (!check.valid) {
        setErrorKind("INVALID_BARCODE");
        setError(c.invalidBarcode);
        setLookupResult(null);
        return;
      }

      if (inFlightBarcodeRef.current === check.barcode) {
        return;
      }
      inFlightBarcodeRef.current = check.barcode;

      setBarcode(check.barcode);
      setLastAttemptedBarcode(check.barcode);
      setError(null);
      setErrorKind(null);
      setLookupResult(null);
      setBusy(true);

      try {
        const res = await foodService.lookupBarcodePost(check.barcode);
        if (res.data) {
          if (res.data.resolutionStatus === "EXTERNAL_ERROR") {
            setErrorKind("EXTERNAL_ERROR");
            setError(c.tempUnavailable);
            setLookupResult(res.data);
          } else if (res.data.resolutionStatus === "NOT_FOUND") {
            setErrorKind("NOT_FOUND");
            setLookupResult(res.data);
          } else if (res.data.product) {
            navigate(`/foods/${res.data.product.id}`);
          }
        }
      } catch (err) {
        if (err instanceof ApiRequestError) {
          const kind = classifyLookupError(err, err.status, err.code);
          setErrorKind(kind);
          if (kind === "INVALID_BARCODE") {
            setError(c.invalidBarcode);
          } else {
            setError(c.tempUnavailable);
          }
        } else {
          const kind = classifyLookupError(err);
          setErrorKind(kind);
          setError(
            kind === "NETWORK_ERROR" ? c.networkError : c.tempUnavailable
          );
        }
      } finally {
        inFlightBarcodeRef.current = null;
        setBusy(false);
      }
    },
    [c.invalidBarcode, c.networkError, c.tempUnavailable, navigate]
  );

  function handleManualSubmit(e: FormEvent) {
    e.preventDefault();
    void performLookup(barcode);
  }

  function handleRetry() {
    if (lastAttemptedBarcode) {
      void performLookup(lastAttemptedBarcode);
    } else {
      setError(null);
      setErrorKind(null);
      setLookupResult(null);
      setRestartSignal((n) => n + 1);
    }
  }

  function handleFocusManual() {
    manualInputRef.current?.focus();
    manualInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setErrorKind(null);
    if (query.trim().length < 2) return;
    setBusy(true);
    try {
      const res = await foodService.search(query);
      setSearchResults(res.data ?? []);
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
    } finally {
      setBusy(false);
    }
  }

  const pauseScanner =
    busy ||
    lookupResult?.resolutionStatus === "NOT_FOUND" ||
    errorKind === "EXTERNAL_ERROR";

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.scanner.backDashboard}
        </Link>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          {t.scanner.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {t.scanner.subtitle}
        </p>
      </div>

      <div
        role="tablist"
        aria-label={t.scanner.eyebrow}
        className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "barcode"}
          onClick={() => setTab("barcode")}
          className={`tap-target inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "barcode"
              ? "bg-teal-600 text-white"
              : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          <Barcode className="h-4 w-4" aria-hidden="true" />
          {t.scanner.tabBarcode}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "ocr"}
          onClick={() => setTab("ocr")}
          className={`tap-target inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            tab === "ocr"
              ? "bg-teal-600 text-white"
              : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          <Camera className="h-4 w-4" aria-hidden="true" />
          {t.scanner.tabOcr}
        </button>
      </div>

      {tab === "ocr" ? (
        <CameraOcrPanel />
      ) : (
        <div className="space-y-6">
          <section className="easy-border space-y-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <LiveBarcodeScanner
              paused={pauseScanner}
              restartSignal={restartSignal}
              onFocusManual={handleFocusManual}
              onVerifiedBarcode={(code) => void performLookup(code)}
            />

            {busy && (
              <div
                role="status"
                className="flex items-center gap-2.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-semibold text-teal-900 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-200"
              >
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{c.findingProduct}</span>
              </div>
            )}

            {error && !busy && (
              <div
                role="alert"
                className="space-y-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-4 text-sm text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
              >
                <div className="flex items-start gap-2.5">
                  {errorKind === "NETWORK_ERROR" ||
                  errorKind === "EXTERNAL_ERROR" ? (
                    <WifiOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="font-semibold">{error}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    {c.retryButton}
                  </button>
                  <button
                    type="button"
                    onClick={handleFocusManual}
                    className="tap-target rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {c.enterManualAction}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("ocr")}
                    className="tap-target rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {c.scanLabelAction}
                  </button>
                </div>
              </div>
            )}

            {lookupResult?.resolutionStatus === "NOT_FOUND" && !busy && (
              <div className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 dark:border-amber-900 dark:bg-amber-950/30">
                <div className="flex items-start gap-2 text-sm font-semibold text-amber-950 dark:text-amber-100">
                  <CircleHelp
                    className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                    aria-hidden="true"
                  />
                  <span>
                    {c.productNotFound}
                    {lastAttemptedBarcode ? ` (Barcode read: ${lastAttemptedBarcode})` : ""}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setTab("ocr")}
                    className="tap-target rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    {c.scanLabelAction}
                  </button>
                  <button
                    type="button"
                    onClick={handleFocusManual}
                    className="tap-target rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {c.enterManualAction}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBarcode("");
                      setLookupResult(null);
                      setError(null);
                      setErrorKind(null);
                      setRestartSignal((n) => n + 1);
                    }}
                    className="tap-target rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    {c.tryAnotherAction}
                  </button>
                </div>
              </div>
            )}

            <form
              onSubmit={handleManualSubmit}
              className="space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800"
            >
              <label
                htmlFor="barcode-input"
                className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100"
              >
                <Barcode className="h-4 w-4 text-teal-600" aria-hidden="true" />
                {t.scanner.barcodeLabel}
              </label>
              <div className="flex flex-wrap gap-3">
                <input
                  ref={manualInputRef}
                  id="barcode-input"
                  type="text"
                  inputMode="numeric"
                  value={barcode}
                  onChange={(e) => {
                    setBarcode(e.target.value);
                    if (errorKind === "INVALID_BARCODE") {
                      setError(null);
                      setErrorKind(null);
                    }
                  }}
                  placeholder={t.scanner.barcodePlaceholder}
                  className="tap-target flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-mono text-sm tracking-wider text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="tap-target rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                >
                  {busy ? c.findingProduct : t.scanner.lookupButton}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.scanner.noAutoLog}
              </p>
            </form>
          </section>

          <section className="easy-border rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <form onSubmit={(e) => void handleSearch(e)} className="space-y-4">
              <label
                htmlFor="food-search"
                className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100"
              >
                <Search className="h-4 w-4 text-teal-600" aria-hidden="true" />
                {t.scanner.searchLabel}
              </label>
              <div className="flex flex-wrap gap-3">
                <input
                  id="food-search"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.scanner.searchPlaceholder}
                  className="tap-target flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="tap-target rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {t.scanner.searchButton}
                </button>
              </div>
            </form>

            {searchResults && (
              <div className="mt-5 space-y-2">
                {searchResults.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {t.scanner.noResults}
                  </p>
                ) : (
                  searchResults.map((item) => (
                    <Link
                      key={item.id}
                      to={`/foods/${item.id}`}
                      className="tap-target flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60"
                    >
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {item.productName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {item.brand ?? item.dataSource}
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {item.verificationStatus}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
