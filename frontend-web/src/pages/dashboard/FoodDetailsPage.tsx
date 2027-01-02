import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  GitCompareArrows,
  Heart,
  Info,
  Package,
  Scale,
  ScanBarcode,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import { dailyFeaturesService } from "../../services/dailyFeatures.service";
import { foodService } from "../../services/food.service";
import { trackingService } from "../../services/tracking.service";
import type {
  FoodProductView,
  NutritionSnapshot,
  PortionCalculationResponse,
} from "../../types/api";

function formatVal(
  val: number | null | undefined,
  unit: string,
  unknownLabel: string
) {
  if (val === null || val === undefined) return unknownLabel;
  return `${Number(val).toFixed(unit === "kcal" ? 0 : 1)} ${unit}`;
}

function formatSourceLabel(dataSource: string) {
  if (dataSource === "OPEN_FOOD_FACTS") {
    return "Open Food Facts (Community DB — NOT FSSAI-verified)";
  }
  if (dataSource === "USER_SUBMITTED") {
    return "User-entered (Verify against packet label)";
  }
  return dataSource;
}

export function FoodDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = usePreferences();

  const [product, setProduct] = useState<FoodProductView | null>(null);
  const [portion, setPortion] = useState<PortionCalculationResponse | null>(
    null
  );
  const [selectedCount, setSelectedCount] = useState(2);
  const [customCount, setCustomCount] = useState("2");
  const [selectedServings, setSelectedServings] = useState(1);
  const [customServings, setCustomServings] = useState("1");
  const [showWholePack, setShowWholePack] = useState(false);
  const [userPieceWeight, setUserPieceWeight] = useState("");
  const [userNetWeight, setUserNetWeight] = useState("");
  const [userPieceCount, setUserPieceCount] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [calcBusy, setCalcBusy] = useState(false);

  const [mealType, setMealType] = useState("SNACK");
  const [logQuantityG, setLogQuantityG] = useState("30");
  const [loggedMsg, setLoggedMsg] = useState<string | null>(null);
  const [isFav, setIsFav] = useState(false);

  const runPortionCalc = useCallback(
    async (
      productId: string,
      biscuitCount: number,
      pieceWeightOverride?: string,
      netWeightOverride?: string,
      pieceCountOverride?: string,
      servingsOverride?: number
    ) => {
      setCalcBusy(true);
      try {
        const pw = Number(pieceWeightOverride);
        const nw = Number(netWeightOverride);
        const pc = Number(pieceCountOverride);
        const res = await foodService.calculatePortion(productId, {
          biscuitCount: biscuitCount > 0 ? biscuitCount : 1,
          selectedServings:
            servingsOverride && servingsOverride > 0 ? servingsOverride : 1,
          pieceWeightG:
            pieceWeightOverride && Number.isFinite(pw) && pw > 0
              ? pw
              : undefined,
          netWeightG:
            netWeightOverride && Number.isFinite(nw) && nw > 0 ? nw : undefined,
          pieceCount:
            pieceCountOverride && Number.isFinite(pc) && pc > 0
              ? Math.round(pc)
              : undefined,
        });
        if (res.data) {
          setPortion(res.data);
          if (res.data.forSelectedServings?.weightG && servingsOverride) {
            setLogQuantityG(String(res.data.forSelectedServings.weightG));
          } else if (res.data.forSelectedQuantity?.weightG) {
            setLogQuantityG(String(res.data.forSelectedQuantity.weightG));
          } else if (res.data.declaredServingSize) {
            setLogQuantityG(String(res.data.declaredServingSize));
          }
        }
      } catch (err) {
        setError(
          err instanceof ApiRequestError ? err.message : t.auth.backendRequired
        );
      } finally {
        setCalcBusy(false);
      }
    },
    [t.auth.backendRequired]
  );

  useEffect(() => {
    if (!id) return;
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await foodService.getById(id);
        if (!active || !res.data) return;
        setProduct(res.data);
        if (res.data.netWeightG) {
          setUserNetWeight(String(res.data.netWeightG));
        }
        if (res.data.nutrition?.servingSize) {
          setLogQuantityG(String(res.data.nutrition.servingSize));
        }
        await runPortionCalc(id, 2);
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
  }, [id, runPortionCalc, t.auth.backendRequired]);

  async function handleSelectCount(n: number) {
    setSelectedCount(n);
    setCustomCount(String(n));
    if (id) {
      await runPortionCalc(id, n, userPieceWeight, userNetWeight, userPieceCount);
    }
  }

  async function handleApplyWeights() {
    if (!id) return;
    await runPortionCalc(
      id,
      selectedCount,
      userPieceWeight,
      userNetWeight,
      userPieceCount
    );
  }

  async function toggleFavourite() {
    if (!id) return;
    try {
      if (isFav) {
        await dailyFeaturesService.removeFavourite(id);
        setIsFav(false);
      } else {
        await dailyFeaturesService.addFavourite(id);
        setIsFav(true);
      }
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
    }
  }

  async function handleLogConsumption() {
    if (!id) return;
    const qty = Number(logQuantityG);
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
      setLoggedMsg(`Logged ${qty} g to today's summary (${mealType}).`);
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
    } finally {
      setCalcBusy(false);
    }
  }

  const renderSnapshotGrid = (snap: NutritionSnapshot) => (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
      {[
        ["Energy", formatVal(snap.energyKcal, "kcal", t.scanner.unknown)],
        ["Total Sugar", formatVal(snap.totalSugarG, "g", t.scanner.unknown)],
        ["Added Sugar", formatVal(snap.addedSugarG, "g", t.scanner.unknown)],
        ["Free Sugar", formatVal(snap.freeSugarG, "g", t.scanner.unknown)],
        ["Carbs", formatVal(snap.carbohydratesG, "g", t.scanner.unknown)],
        ["Protein", formatVal(snap.proteinG, "g", t.scanner.unknown)],
        ["Fat", formatVal(snap.fatG, "g", t.scanner.unknown)],
        ["Sodium", formatVal(snap.sodiumMg, "mg", t.scanner.unknown)],
      ].map(([label, val]) => (
        <div
          key={label}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/60"
        >
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p
            className={`mt-0.5 text-sm font-bold ${
              val === t.scanner.unknown
                ? "text-amber-700 dark:text-amber-300"
                : "text-slate-900 dark:text-white"
            }`}
          >
            {val}
          </p>
        </div>
      ))}
    </div>
  );

  const isExternalDb = product?.dataSource === "OPEN_FOOD_FACTS";

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/scanner"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Scanner
        </Link>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Scan only — not auto-logged
        </span>
      </div>

      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          Loading product details and calculating portion breakdown...
        </div>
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
        <>
          {/* HEADER: Product Identity & Provenance */}
          <article className="easy-border rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-col gap-5 sm:flex-row">
              <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
                {product.imageUrl ? (
                  <img
                    src={product.imageUrl}
                    alt={product.productName}
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <Package
                    className="h-10 w-10 text-slate-400"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                      {product.productName}
                    </h1>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {[product.brand, product.category]
                        .filter(Boolean)
                        .join(" · ") || "Packaged Food"}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      isExternalDb
                        ? "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        : "bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300"
                    }`}
                  >
                    {isExternalDb ? (
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {isExternalDb
                      ? "EXTERNAL_DATABASE"
                      : product.verificationStatus}
                  </span>
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                  {product.barcode && (
                    <span>
                      <strong>Barcode:</strong> {product.barcode}
                    </span>
                  )}
                  {product.netWeightG != null && (
                    <span>
                      <strong>Net Weight:</strong> {product.netWeightG}{" "}
                      {product.netWeightUnit ?? "g"}
                    </span>
                  )}
                  {product.retrievedAt && (
                    <span>
                      <strong>Retrieved:</strong>{" "}
                      {new Date(product.retrievedAt).toLocaleDateString()}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  <strong>Source:</strong> {formatSourceLabel(product.dataSource)}
                  {product.sourceUrl && (
                    <>
                      {" · "}
                      <a
                        href={product.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-teal-700 hover:underline dark:text-teal-400"
                      >
                        View source record
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </>
                  )}
                </p>
              </div>
            </div>

            {product.needsUserConfirmation && (
              <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                Some nutrition fields are missing or come from community data.
                Always compare with the physical packet label before relying on
                exact numbers.
              </div>
            )}
          </article>

          {/* KNOW YOUR PORTION: Serving Selector & Whole-Pack Analysis */}
          {portion && (portion.forSelectedServings || portion.wholePack) && (
            <section className="easy-border space-y-4 rounded-3xl border-2 border-teal-300 bg-teal-50/40 p-6 shadow-sm dark:border-teal-800 dark:bg-teal-950/25">
              <div className="space-y-1">
                <h2 className="text-sm font-extrabold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                  {t.portion.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {t.portion.servingNotDaily}
                </p>
                {portion.declaredServingSize != null && (
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                    Declared serving: {portion.declaredServingSize}{" "}
                    {portion.declaredServingUnit ?? "g"}
                    {portion.servingsPerPackage != null && (
                      <>
                        {" · "}
                        {portion.servingsApproximate
                          ? `${t.portion.approxNote} `
                          : ""}
                        {portion.servingsPerPackage} servings per packet
                      </>
                    )}
                  </p>
                )}
              </div>

              {!portion.forSelectedServings && portion.wholePack && (
                <div className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800 dark:bg-amber-950/30">
                  <p className="text-xs font-bold text-amber-950 dark:text-amber-200">
                    {t.portion.wholePackTitle}: {portion.wholePack.weightG} g
                  </p>
                  {renderSnapshotGrid(portion.wholePack)}
                </div>
              )}

              {portion.forSelectedServings && (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { label: t.portion.halfServing, val: 0.5 },
                      { label: t.portion.oneServing, val: 1 },
                      { label: t.portion.twoServings, val: 2 },
                      { label: t.portion.threeServings, val: 3 },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => {
                          setShowWholePack(false);
                          setSelectedServings(opt.val);
                          setCustomServings(String(opt.val));
                          if (id) {
                            void runPortionCalc(
                              id,
                              selectedCount,
                              userPieceWeight,
                              userNetWeight,
                              userPieceCount,
                              opt.val
                            );
                          }
                        }}
                        className={`tap-target rounded-xl px-4 py-2 text-xs font-bold transition ${
                          !showWholePack && selectedServings === opt.val
                            ? "bg-teal-600 text-white"
                            : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                    {portion.wholePack && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowWholePack(true);
                          setLogQuantityG(String(portion.wholePack!.weightG));
                        }}
                        className={`tap-target rounded-xl px-4 py-2 text-xs font-bold transition ${
                          showWholePack
                            ? "bg-amber-600 text-white"
                            : "border border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200"
                        }`}
                      >
                        {t.portion.wholePack}
                      </button>
                    )}
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step="0.5"
                        min="0.1"
                        value={customServings}
                        onChange={(e) => setCustomServings(e.target.value)}
                        aria-label="Custom servings"
                        className="tap-target w-20 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const v = Math.max(0.1, Number(customServings) || 1);
                          setShowWholePack(false);
                          setSelectedServings(v);
                          if (id) {
                            void runPortionCalc(
                              id,
                              selectedCount,
                              userPieceWeight,
                              userNetWeight,
                              userPieceCount,
                              v
                            );
                          }
                        }}
                        className="tap-target rounded-xl border border-teal-600 px-3 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300"
                      >
                        Apply
                      </button>
                    </div>
                  </div>

                  {!showWholePack ? (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Selected: {selectedServings} serving(s) (~
                        {portion.forSelectedServings.weightG} g)
                        {portion.forSelectedServings.printedAddedSugarRdaPct != null
                          ? ` · ${portion.forSelectedServings.printedAddedSugarRdaPct}% printed added-sugar RDA`
                          : ""}
                      </p>
                      {renderSnapshotGrid(portion.forSelectedServings)}
                    </div>
                  ) : (
                    portion.wholePack && (
                      <div className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800 dark:bg-amber-950/30">
                        <p className="text-xs font-bold text-amber-950 dark:text-amber-200">
                          {t.portion.wholePackTitle}: {portion.wholePack.weightG} g
                          {portion.servingsPerPackage != null &&
                            ` — Eating the entire packet means consuming ${
                              portion.servingsApproximate ? "approximately " : ""
                            }${portion.servingsPerPackage} declared servings.`}
                        </p>
                        {renderSnapshotGrid(portion.wholePack)}
                      </div>
                    )
                  )}
                </>
              )}
            </section>
          )}

          {/* SECTION 3 (High Visibility): Sugar Breakdown */}
          <section className="easy-border rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              Section 3 · Sugar Breakdown (per{" "}
              {product.nutrition?.basisQuantity ?? 100}{" "}
              {product.nutrition?.basisUnit ?? "g"})
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                {
                  title: "TOTAL SUGARS",
                  value: product.nutrition?.totalSugarG,
                  note: "All naturally occurring + added sugars combined.",
                },
                {
                  title: "ADDED SUGARS",
                  value: product.nutrition?.addedSugarG,
                  note: "Sugars added during processing (FSSAI label term).",
                },
                {
                  title: "FREE SUGARS",
                  value: product.nutrition?.freeSugarG,
                  note: "WHO basis (includes honey, syrups, fruit juice concentrates).",
                },
              ].map((item) => {
                const isUnknown = item.value === null || item.value === undefined;
                return (
                  <div
                    key={item.title}
                    className={`rounded-2xl border p-4 ${
                      isUnknown
                        ? "border-amber-200 bg-amber-50/50 dark:border-amber-900/60 dark:bg-amber-950/20"
                        : "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50"
                    }`}
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {item.title}
                    </p>
                    <p
                      className={`mt-1 text-2xl font-extrabold ${
                        isUnknown
                          ? "text-amber-700 dark:text-amber-300"
                          : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {isUnknown ? t.scanner.unknown : `${item.value} g`}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {item.note}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* SECTION 1: Nutrition Per Biscuit / Piece */}
          {portion && (
            <section className="easy-border space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                  Section 1 · Nutrition Per Piece ({portion.categoryType.replace(/_/g, " ")})
                </h2>
                {portion.pieceWeightG != null && (
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {portion.pieceWeightG} g / piece
                    {portion.pieceWeightEstimated ? " (estimate)" : ""}
                  </span>
                )}
              </div>

              {portion.perBiscuit ? (
                renderSnapshotGrid(portion.perBiscuit)
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-950/40 dark:text-slate-300">
                  <p className="font-semibold">
                    Piece weight is not available in the product record.
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    We never invent a biscuit weight. Enter the weight of one
                    piece, or enter net packet weight and number of pieces to
                    calculate per-piece nutrition.
                  </p>
                </div>
              )}

              <div className="grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-4 dark:border-slate-800">
                <label className="space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>1 piece weight (g)</span>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={userPieceWeight}
                    onChange={(e) => setUserPieceWeight(e.target.value)}
                    placeholder="e.g. 9.5"
                    className="tap-target w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>Packet net weight (g)</span>
                  <input
                    type="number"
                    min="1"
                    step="0.1"
                    value={userNetWeight}
                    onChange={(e) => setUserNetWeight(e.target.value)}
                    placeholder="e.g. 120"
                    className="tap-target w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </label>
                <label className="space-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                  <span>Pieces in packet</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={userPieceCount}
                    onChange={(e) => setUserPieceCount(e.target.value)}
                    placeholder="e.g. 12"
                    className="tap-target w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </label>
                <div className="flex items-end">
                  <button
                    type="button"
                    disabled={calcBusy}
                    onClick={() => void handleApplyWeights()}
                    className="tap-target w-full rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                  >
                    {calcBusy ? "Calculating..." : "Calculate"}
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* SECTION 2: Nutrition Per Serving & Per 100 g */}
          {product.nutrition && (
            <section className="easy-border space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                Section 2 · Nutrition Per Declared Serving & Per 100{" "}
                {product.nutrition.basisUnit}
              </h2>

              {portion?.perServing && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Manufacturer-declared serving: {portion.declaredServingSize}{" "}
                    {portion.declaredServingUnit ?? "g"}
                    {portion.biscuitsPerServing != null
                      ? ` (~${portion.biscuitsPerServing} pieces)`
                      : ""}
                  </p>
                  {renderSnapshotGrid(portion.perServing)}
                </div>
              )}

              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-950 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5">Nutrient</th>
                      <th className="px-4 py-2.5 text-right">
                        Per {product.nutrition.basisQuantity}{" "}
                        {product.nutrition.basisUnit}
                      </th>
                      {portion?.perServing && (
                        <th className="px-4 py-2.5 text-right">
                          Per Serving ({portion.declaredServingSize}
                          {portion.declaredServingUnit ?? "g"})
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {[
                      ["Energy", product.nutrition.energyKcal, portion?.perServing?.energyKcal, "kcal"],
                      ["Total Sugars", product.nutrition.totalSugarG, portion?.perServing?.totalSugarG, "g"],
                      ["Added Sugars", product.nutrition.addedSugarG, portion?.perServing?.addedSugarG, "g"],
                      ["Free Sugars", product.nutrition.freeSugarG, portion?.perServing?.freeSugarG, "g"],
                      ["Carbohydrates", product.nutrition.carbohydratesG, portion?.perServing?.carbohydratesG, "g"],
                      ["Protein", product.nutrition.proteinG, portion?.perServing?.proteinG, "g"],
                      ["Fat", product.nutrition.fatG, portion?.perServing?.fatG, "g"],
                      ["Saturated Fat", product.nutrition.saturatedFatG, portion?.perServing?.saturatedFatG, "g"],
                      ["Sodium", product.nutrition.sodiumMg, portion?.perServing?.sodiumMg, "mg"],
                    ].map(([label, per100Val, perServVal, unit]) => (
                      <tr key={label as string}>
                        <td className="px-4 py-2.5 font-medium text-slate-700 dark:text-slate-300">
                          {label}
                        </td>
                        <td className="px-4 py-2.5 text-right font-semibold text-slate-900 dark:text-white">
                          {formatVal(
                            per100Val as number | null,
                            unit as string,
                            t.scanner.unknown
                          )}
                        </td>
                        {portion?.perServing && (
                          <td className="px-4 py-2.5 text-right font-semibold text-slate-900 dark:text-white">
                            {formatVal(
                              perServVal as number | null,
                              unit as string,
                              t.scanner.unknown
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* SECTION 5: How many biscuits are you considering? */}
          {portion && (
            <section className="easy-border space-y-4 rounded-3xl border border-teal-200 bg-teal-50/40 p-6 shadow-sm dark:border-teal-900/60 dark:bg-teal-950/20">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Section 5 · How many biscuits / pieces are you considering?
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Select a quantity to see backend-calculated nutrition. None of
                these options are labeled universally safe or unsafe.
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => void handleSelectCount(n)}
                    className={`tap-target rounded-xl px-4 py-2 text-sm font-semibold transition ${
                      selectedCount === n
                        ? "bg-teal-600 text-white"
                        : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    }`}
                  >
                    {n} {n === 1 ? "biscuit" : "biscuits"}
                  </button>
                ))}
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={customCount}
                    onChange={(e) => setCustomCount(e.target.value)}
                    aria-label="Custom biscuit quantity"
                    className="tap-target w-20 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = Math.max(1, Math.round(Number(customCount) || 1));
                      void handleSelectCount(val);
                    }}
                    className="tap-target rounded-xl border border-teal-600 px-3 py-2 text-xs font-semibold text-teal-700 hover:bg-teal-50 dark:text-teal-300"
                  >
                    Custom
                  </button>
                </div>
              </div>

              {portion.forSelectedQuantity ? (
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Selected: {portion.selectedQuantity} piece(s) (~
                    {portion.forSelectedQuantity.weightG} g)
                  </p>
                  {renderSnapshotGrid(portion.forSelectedQuantity)}
                </div>
              ) : (
                <p className="text-xs font-medium text-amber-800 dark:text-amber-200">
                  Enter a piece weight or packet net weight + piece count in
                  Section 1 above to calculate nutrition for {selectedCount}{" "}
                  piece(s).
                </p>
              )}

              {/* Explicit Action: Add to Food Log (NEVER automatic) */}
              <div className="flex flex-wrap items-center gap-3 border-t border-teal-200/70 pt-4 dark:border-teal-900/50">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Grams to log:
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={logQuantityG}
                    onChange={(e) => setLogQuantityG(e.target.value)}
                    className="tap-target w-24 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </label>
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value)}
                  className="tap-target rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  <option value="BREAKFAST">Breakfast</option>
                  <option value="LUNCH">Lunch</option>
                  <option value="DINNER">Dinner</option>
                  <option value="SNACK">Snack</option>
                </select>
                <button
                  type="button"
                  disabled={calcBusy}
                  onClick={() => void handleLogConsumption()}
                  className="tap-target inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Add to Food Log
                </button>
              </div>
              {loggedMsg && (
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  {loggedMsg}{" "}
                  <Link to="/dashboard" className="underline">
                    View dashboard
                  </Link>{" "}
                  ·{" "}
                  <Link to="/track" className="underline">
                    Track meals
                  </Link>
                </p>
              )}
            </section>
          )}

          {/* SECTION 4: Ingredient Information */}
          <section className="easy-border space-y-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                Section 4 · Ingredient Information
              </h2>
              <Link
                to="/discover/ingredients"
                className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
              >
                Check Hidden Sugars →
              </Link>
            </div>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {product.ingredientsText ??
                "Ingredient list is not available in the imported record. Check the back of the packet."}
            </p>
          </section>

          {/* SECTION 6: Nutrition Explanation & Limitations */}
          {portion && (
            <section className="easy-border space-y-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                <Info className="h-4 w-4" aria-hidden="true" />
                Section 6 · Evidence-Based Nutrition Explanation
              </h2>

              {portion.dailyContext && (
                <div className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-700 dark:bg-slate-950/60 dark:text-slate-300">
                  <p>
                    <strong>Recorded today:</strong> Total{" "}
                    {portion.dailyContext.recordedTotalSugarG} g · Added{" "}
                    {portion.dailyContext.recordedAddedSugarG} g · Free{" "}
                    {portion.dailyContext.recordedFreeSugarG} g
                  </p>
                  {portion.dailyContext.guidelineMaxFreeSugarG != null && (
                    <p className="mt-1">
                      <strong>Reference ({portion.dailyContext.guidelineSourceBody} {portion.dailyContext.guidelineVersion}):</strong>{" "}
                      {portion.dailyContext.guidelineMaxFreeSugarG} g free sugar/day{" "}
                      {portion.dailyContext.remainingAfterSelectionFreeSugarG != null
                        ? `· Remaining after selection: ${portion.dailyContext.remainingAfterSelectionFreeSugarG} g`
                        : "· Remaining cannot be calculated because free sugar is Unknown"}
                    </p>
                  )}
                  {portion.dailyContext.guidelineNote && (
                    <p className="mt-1 text-slate-500 dark:text-slate-400">
                      {portion.dailyContext.guidelineNote}
                    </p>
                  )}
                </div>
              )}

              <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700 dark:text-slate-300">
                {portion.explanation.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>

              {portion.warnings.length > 0 && (
                <div className="space-y-1 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-200">
                  <p className="font-bold">Data Limitations & Warnings</p>
                  <ul className="list-disc space-y-0.5 pl-4">
                    {portion.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* SECTION 7: Official Source References */}
          <section className="easy-border space-y-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Section 7 · Official Source References
            </h2>
            <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
              <li>
                • <strong>WHO Guideline (2015):</strong> Sugars intake for adults
                and children (free sugars reference — educational guidance, not
                a medical prescription).
              </li>
              <li>
                • <strong>FSSAI Labelling & Display Regulations:</strong> Added
                sugar declaration basis on packaged Indian foods.
              </li>
              {product.sourceUrl && (
                <li>
                  • <strong>Product Data Source:</strong>{" "}
                  <a
                    href={product.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-teal-700 underline dark:text-teal-400"
                  >
                    {product.sourceUrl}
                  </a>{" "}
                  (community-contributed, not FSSAI-verified).
                </li>
              )}
            </ul>
          </section>

          {/* BOTTOM ACTION BAR */}
          <div className="flex flex-wrap gap-3 pb-6">
            <button
              type="button"
              onClick={() => void toggleFavourite()}
              aria-pressed={isFav}
              className={`tap-target inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                isFav
                  ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                  : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              }`}
            >
              <Heart
                className={`h-4 w-4 ${isFav ? "fill-current" : ""}`}
                aria-hidden="true"
              />
              {isFav ? "Saved to Favourites" : "Save to Favourites"}
            </button>
            <Link
              to="/discover/compare"
              className="tap-target inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
              Compare Product
            </Link>
            <Link
              to="/scanner"
              className="tap-target inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <ScanBarcode className="h-4 w-4" aria-hidden="true" />
              Scan Another Product
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
