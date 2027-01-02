import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, ArrowLeftRight, Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import { foodService } from "../../services/food.service";
import {
  intelligenceService,
  type CompareResponse,
} from "../../services/intelligence.service";
import type { FoodProductView } from "../../types/api";

export function ComparePage() {
  const { t } = usePreferences();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoodProductView[]>([]);
  const [selected, setSelected] = useState<FoodProductView[]>([]);
  const [comparison, setComparison] = useState<CompareResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setError(null);
    try {
      const res = await foodService.search(query);
      setResults(res.data ?? []);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
    }
  }

  function addProduct(p: FoodProductView) {
    if (selected.some((s) => s.id === p.id) || selected.length >= 4) return;
    setSelected((prev) => [...prev, p]);
  }

  async function runCompare() {
    if (selected.length < 2) return;
    setError(null);
    try {
      const res = await intelligenceService.compare(selected.map((s) => s.id));
      if (res.data) setComparison(res.data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
    }
  }

  const fmt = (val: number | null | undefined, unit: string) =>
    val === null || val === undefined ? t.scanner.unknown : `${val} ${unit}`;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <Link to="/discover" className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.bottomNav.discover}
        </Link>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          <ArrowLeftRight className="h-6 w-6 text-teal-600" aria-hidden="true" />
          Product Comparison
        </h1>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleSearch(e)} className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search products to compare (2–4)..."
          className="tap-target flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
        <button type="submit" className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700">
          <Search className="h-4 w-4" aria-hidden="true" />
          Search
        </button>
      </form>

      {results.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {results.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => addProduct(r)}
              className="tap-target rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              + {r.productName}
            </button>
          ))}
        </div>
      )}

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {selected.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
              {s.productName}
              <button type="button" onClick={() => setSelected((p) => p.filter((x) => x.id !== s.id))} aria-label={`Remove ${s.productName}`}>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          ))}
          <button
            type="button"
            disabled={selected.length < 2}
            onClick={() => void runCompare()}
            className="tap-target rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            Compare ({selected.length})
          </button>
        </div>
      )}

      {comparison && (
        <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="py-2 pr-4 font-semibold text-slate-500">Metric</th>
                {comparison.products.map((p) => (
                  <th key={p.id} className="py-2 pr-4 font-bold text-slate-900 dark:text-white">
                    {p.productName}
                    {comparison.lowerTotalSugarProductId === p.id && (
                      <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                        Lower Sugar
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {[
                ["Serving Size", (p: FoodProductView) => p.nutrition?.servingSize ? `${p.nutrition.servingSize} ${p.nutrition.servingUnit ?? "g"}` : t.scanner.unknown],
                ["Total Sugar (per 100g/ml)", (p: FoodProductView) => fmt(p.nutrition?.totalSugarG, "g")],
                ["Added Sugar (per 100g/ml)", (p: FoodProductView) => fmt(p.nutrition?.addedSugarG, "g")],
                ["Free Sugar (per 100g/ml)", (p: FoodProductView) => fmt(p.nutrition?.freeSugarG, "g")],
                ["Calories", (p: FoodProductView) => fmt(p.nutrition?.energyKcal, "kcal")],
                ["Carbs", (p: FoodProductView) => fmt(p.nutrition?.carbohydratesG, "g")],
                ["Protein", (p: FoodProductView) => fmt(p.nutrition?.proteinG, "g")],
                ["Fat", (p: FoodProductView) => fmt(p.nutrition?.fatG, "g")],
                ["Saturated Fat", (p: FoodProductView) => fmt(p.nutrition?.saturatedFatG, "g")],
                ["Trans Fat", (p: FoodProductView) => fmt(p.nutrition?.transFatG, "g")],
                ["Sodium", (p: FoodProductView) => fmt(p.nutrition?.sodiumMg, "mg")],
              ].map(([label, fn]) => (
                <tr key={label as string}>
                  <td className="py-2.5 pr-4 font-medium text-slate-600 dark:text-slate-300">{label as string}</td>
                  {comparison.products.map((p) => (
                    <td key={p.id} className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">
                      {(fn as (p: FoodProductView) => string)(p)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            {comparison.comparisonNote}
          </p>
        </div>
      )}
    </div>
  );
}
