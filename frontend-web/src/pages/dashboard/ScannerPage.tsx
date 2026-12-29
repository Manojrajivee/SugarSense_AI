import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Barcode,
  Camera,
  CheckCircle2,
  CircleHelp,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";
import { CameraOcrPanel } from "../../components/scanner/CameraOcrPanel";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import { foodService } from "../../services/food.service";
import type { BarcodeLookupResponse, FoodProductView } from "../../types/api";

export function ScannerPage() {
  const { t } = usePreferences();

  const [tab, setTab] = useState<"barcode" | "ocr">("barcode");
  const [barcode, setBarcode] = useState("");
  const [lookupResult, setLookupResult] =
    useState<BarcodeLookupResponse | null>(null);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<FoodProductView[] | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleBarcodeLookup(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLookupResult(null);
    if (!barcode.trim()) return;
    setBusy(true);
    try {
      const res = await foodService.lookupBarcode(barcode);
      if (res.data) setLookupResult(res.data);
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    setError(null);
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

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <div className="space-y-3">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.scanner.backDashboard}
        </Link>
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
          {t.scanner.eyebrow}
        </p>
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
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <section className="easy-border rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <form onSubmit={(e) => void handleBarcodeLookup(e)} className="space-y-4">
              <label
                htmlFor="barcode-input"
                className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100"
              >
                <Barcode className="h-4 w-4 text-teal-600" aria-hidden="true" />
                {t.scanner.barcodeLabel}
              </label>
              <div className="flex flex-wrap gap-3">
                <input
                  id="barcode-input"
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder={t.scanner.barcodePlaceholder}
                  className="tap-target flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="tap-target rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                >
                  {busy ? t.scanner.lookingUp : t.scanner.lookupButton}
                </button>
              </div>
            </form>

            {lookupResult && (
              <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {lookupResult.resolutionStatus === "VERIFIED" ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <CircleHelp className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  )}
                  <span className="text-slate-900 dark:text-white">
                    {lookupResult.message}
                  </span>
                </div>

                {lookupResult.product && (
                  <div className="mt-4 space-y-2">
                    <p className="text-lg font-bold text-slate-900 dark:text-white">
                      {lookupResult.product.productName}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {t.scanner.noAutoLog}
                    </p>
                    <Link
                      to={`/foods/${lookupResult.product.id}`}
                      className="tap-target mt-2 inline-flex items-center rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                    >
                      {t.scanner.viewDetails}
                    </Link>
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="easy-border rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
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
