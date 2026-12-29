import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, Calculator, CheckCircle2, ShieldCheck } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import { foodService } from "../../services/food.service";
import { nutritionService } from "../../services/nutrition.service";
import { trackingService } from "../../services/tracking.service";
import type { CalculatedNutritionResult, FoodProductView } from "../../types/api";

export function FoodDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = usePreferences();

  const [product, setProduct] = useState<FoodProductView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState("100");
  const [calcResult, setCalcResult] = useState<CalculatedNutritionResult | null>(null);
  const [calcBusy, setCalcBusy] = useState(false);
  const [mealType, setMealType] = useState("SNACK");
  const [loggedMsg, setLoggedMsg] = useState<string | null>(null);

  async function handleLogConsumption() {
    if (!id) return;
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) return;
    setError(null);
    setLoggedMsg(null);
    setCalcBusy(true);
    try {
      await trackingService.logFood({
        clientLogId: crypto.randomUUID(),
        productId: id,
        consumedQuantity: qty,
        mealType,
      });
      setLoggedMsg("Logged to today's summary.");
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
    } finally {
      setCalcBusy(false);
    }
  }

  async function handleCalculate(e: FormEvent) {
    e.preventDefault();
    if (!id) return;
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) return;
    setError(null);
    setCalcBusy(true);
    try {
      const res = await nutritionService.calculate({
        productId: id,
        consumedQuantity: qty,
      });
      if (res.data) setCalcResult(res.data);
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
    } finally {
      setCalcBusy(false);
    }
  }

  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      try {
        const res = await foodService.getById(id);
        if (active && res.data) setProduct(res.data);
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiRequestError ? err.message : t.auth.backendRequired
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, t.auth.backendRequired]);

  const formatNutrient = (val: number | null | undefined, unit: string) =>
    val === null || val === undefined ? t.scanner.unknown : `${val} ${unit}`;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <Link
        to="/scanner"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t.scanner.eyebrow}
      </Link>

      {loading && (
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {t.auth.working}
        </p>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {product && (
        <article className="easy-border rounded-3xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                {product.productName}
              </h1>
              {product.brand && (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  {product.brand}
                </p>
              )}
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {product.verificationStatus}
            </span>
          </div>

          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {t.scanner.sourceLabel}: {product.dataSource} · {t.scanner.noAutoLog}
          </p>

          {product.needsUserConfirmation && (
            <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              {t.scanner.needsConfirm}
            </div>
          )}

          {product.nutrition && (
            <div className="mt-6 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {t.scanner.basisLabel} {product.nutrition.basisQuantity}{" "}
                {product.nutrition.basisUnit}
                {product.nutrition.servingSize
                  ? ` · ${t.scanner.servingLabel}: ${product.nutrition.servingSize} ${product.nutrition.servingUnit ?? ""}`
                  : ""}
              </p>

              <dl className="divide-y divide-slate-200 rounded-2xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {[
                  [t.scanner.fields.energy, formatNutrient(product.nutrition.energyKcal, "kcal")],
                  [t.scanner.fields.totalSugar, formatNutrient(product.nutrition.totalSugarG, "g")],
                  [t.scanner.fields.addedSugar, formatNutrient(product.nutrition.addedSugarG, "g")],
                  [t.scanner.fields.freeSugar, formatNutrient(product.nutrition.freeSugarG, "g")],
                  [t.scanner.fields.carbs, formatNutrient(product.nutrition.carbohydratesG, "g")],
                  [t.scanner.fields.protein, formatNutrient(product.nutrition.proteinG, "g")],
                  [t.scanner.fields.fat, formatNutrient(product.nutrition.fatG, "g")],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between px-4 py-3 text-sm"
                  >
                    <dt className="font-medium text-slate-700 dark:text-slate-300">
                      {label}
                    </dt>
                    <dd
                      className={`font-semibold ${
                        value === t.scanner.unknown
                          ? "text-amber-700 dark:text-amber-300"
                          : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {product.nutrition && (
            <form
              onSubmit={(e) => void handleCalculate(e)}
              className="mt-8 space-y-4 rounded-2xl border border-teal-200 bg-teal-50/40 p-5 dark:border-teal-900/60 dark:bg-teal-950/20"
            >
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Calculator className="h-4 w-4 text-teal-600" aria-hidden="true" />
                Portion & Serving Calculator ({product.nutrition.basisUnit})
              </h2>
              <div className="flex flex-wrap gap-3">
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="tap-target w-36 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={calcBusy}
                  className="tap-target rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                >
                  {calcBusy ? t.auth.working : "Calculate"}
                </button>
              </div>
              {calcResult && (
                <div className="space-y-1 text-xs text-slate-700 dark:text-slate-200">
                  <p>
                    <strong>{t.scanner.fields.totalSugar}:</strong>{" "}
                    {formatNutrient(calcResult.totalSugarG, "g")} ·{" "}
                    <strong>{t.scanner.fields.addedSugar}:</strong>{" "}
                    {formatNutrient(calcResult.addedSugarG, "g")} ·{" "}
                    <strong>{t.scanner.fields.freeSugar}:</strong>{" "}
                    {formatNutrient(calcResult.freeSugarG, "g")}
                  </p>
                  {calcResult.freeSugarPercentOfGuideline !== null && (
                    <p>
                      Guideline share: {calcResult.freeSugarPercentOfGuideline}%
                      {calcResult.guidelineSource
                        ? ` (${calcResult.guidelineSource} ${calcResult.guidelineVersion ?? ""})`
                        : ""}
                    </p>
                  )}
                  <p className="text-slate-500 dark:text-slate-400">
                    {t.scanner.noAutoLog}
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 border-t border-teal-200/70 pt-4 dark:border-teal-900/50">
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value)}
                  className="tap-target rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="BREAKFAST">Breakfast</option>
                  <option value="LUNCH">Lunch</option>
                  <option value="DINNER">Dinner</option>
                  <option value="SNACK">Snack</option>
                  <option value="PRE_WORKOUT">Pre-workout</option>
                  <option value="POST_WORKOUT">Post-workout</option>
                </select>
                <button
                  type="button"
                  disabled={calcBusy}
                  onClick={() => void handleLogConsumption()}
                  className="tap-target inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Confirm & log consumed
                </button>
              </div>
              {loggedMsg && (
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  {loggedMsg}{" "}
                  <Link to="/dashboard" className="underline">
                    View dashboard
                  </Link>{" "}
                  ·{" "}
                  <Link to="/history" className="underline">
                    View history
                  </Link>
                </p>
              )}
            </form>
          )}
        </article>
      )}
    </div>
  );
}
