import { useState } from "react";
import { Calculator, CircleHelp } from "lucide-react";

interface SugarPieChartProps {
  totalSugarG: number;
  addedOrFreeSugarG: number;
  guidelineMaxG: number | null;
  unknownSugarItems: number;
  loggedItemsCount: number;
  labels: {
    title: string;
    subtitle: string;
    naturalOther: string;
    addedFree: string;
    simulatedExtra: string;
    remaining: string;
    overLimit: string;
    unknownWarn: string;
    calcTitle: string;
    extraLabel: string;
    limitLabel: string;
    previewBadge: string;
    ofLimit: string;
    resetBtn: string;
  };
}

interface Slice {
  key: string;
  label: string;
  value: number;
  color: string;
}

export function SugarPieChart({
  totalSugarG,
  addedOrFreeSugarG,
  guidelineMaxG,
  unknownSugarItems,
  loggedItemsCount,
  labels,
}: SugarPieChartProps) {
  const defaultLimit = guidelineMaxG && guidelineMaxG > 0 ? guidelineMaxG : 50;
  const [extraSugar, setExtraSugar] = useState(0);
  const [customLimit, setCustomLimit] = useState<string>(String(defaultLimit));
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const effectiveLimit = Math.max(1, Number(customLimit) || defaultLimit);
  const naturalOther = Math.max(0, totalSugarG - addedOrFreeSugarG);
  const knownAdded = Math.max(0, addedOrFreeSugarG);
  const simulated = Math.max(0, extraSugar);
  const usedForBudget = knownAdded + simulated;
  const remaining = Math.max(0, effectiveLimit - usedForBudget);
  const overAmount = Math.max(0, usedForBudget - effectiveLimit);

  const slices: Slice[] = [
    {
      key: "added",
      label: labels.addedFree,
      value: knownAdded,
      color: "#f59e0b",
    },
    {
      key: "extra",
      label: labels.simulatedExtra,
      value: simulated,
      color: "#8b5cf6",
    },
    {
      key: "natural",
      label: labels.naturalOther,
      value: naturalOther,
      color: "#0d9488",
    },
    {
      key: "remaining",
      label: labels.remaining,
      value: remaining,
      color: "#cbd5e1",
    },
  ].filter((s) => s.value > 0);

  const totalPie = slices.reduce((sum, s) => sum + s.value, 0);
  const percentOfLimit = Math.round((usedForBudget / effectiveLimit) * 100);

  const radius = 72;
  const strokeWidth = 28;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const segments = slices.map((slice) => {
    const fraction = totalPie > 0 ? slice.value / totalPie : 0;
    const dash = fraction * circumference;
    const offset = -cumulative * circumference;
    cumulative += fraction;
    return { ...slice, dash, offset };
  });

  return (
    <section className="easy-border rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {labels.title}
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            {labels.subtitle}
          </p>
        </div>
        {simulated > 0 && (
          <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
            {labels.previewBadge}
          </span>
        )}
      </div>

      <div className="mt-6 grid items-center gap-8 lg:grid-cols-2">
        {/* Donut / Pie Chart */}
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-center">
          <div className="relative h-52 w-52 shrink-0">
            <svg
              viewBox="0 0 200 200"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label={labels.title}
            >
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth={strokeWidth}
                className="dark:stroke-slate-800"
              />
              {segments.map((seg) => (
                <circle
                  key={seg.key}
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={activeKey === seg.key ? strokeWidth + 5 : strokeWidth}
                  strokeDasharray={`${seg.dash} ${circumference}`}
                  strokeDashoffset={seg.offset}
                  className="cursor-pointer transition-all duration-300"
                  onMouseEnter={() => setActiveKey(seg.key)}
                  onMouseLeave={() => setActiveKey(null)}
                  onClick={() =>
                    setActiveKey((prev) => (prev === seg.key ? null : seg.key))
                  }
                />
              ))}
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span
                className={`text-3xl font-extrabold ${
                  overAmount > 0
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-slate-900 dark:text-white"
                }`}
              >
                {percentOfLimit}%
              </span>
              <span className="max-w-[110px] text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {labels.ofLimit} ({effectiveLimit} g)
              </span>
              {overAmount > 0 && (
                <span className="mt-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                  +{overAmount.toFixed(1)} g {labels.overLimit}
                </span>
              )}
            </div>
          </div>

          <ul className="w-full max-w-xs space-y-2.5 text-sm">
            {slices.map((s) => (
              <li
                key={s.key}
                onMouseEnter={() => setActiveKey(s.key)}
                onMouseLeave={() => setActiveKey(null)}
                className={`flex items-center justify-between gap-3 rounded-xl px-3 py-1.5 transition ${
                  activeKey === s.key ? "bg-slate-100 dark:bg-slate-800" : ""
                }`}
              >
                <span className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: s.color }}
                    aria-hidden="true"
                  />
                  <span>{s.label}</span>
                </span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {s.value.toFixed(1)} g
                </span>
              </li>
            ))}
            {loggedItemsCount === 0 && simulated === 0 && (
              <li className="text-xs text-slate-500 dark:text-slate-400">
                {labels.naturalOther}: 0.0 g
              </li>
            )}
          </ul>
        </div>

        {/* Interactive Pie Calculator */}
        <div className="space-y-4 rounded-2xl border border-teal-200 bg-teal-50/40 p-5 dark:border-teal-900/60 dark:bg-teal-950/20">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
              <Calculator className="h-4 w-4 text-teal-600" aria-hidden="true" />
              {labels.calcTitle}
            </h3>
            <button
              type="button"
              onClick={() => {
                setExtraSugar(0);
                setCustomLimit(String(defaultLimit));
              }}
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              {labels.resetBtn}
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-200">
              <label htmlFor="pie-extra-range">{labels.extraLabel}</label>
              <span className="font-bold text-violet-700 dark:text-violet-300">
                +{extraSugar} g
              </span>
            </div>
            <input
              id="pie-extra-range"
              type="range"
              min={0}
              max={100}
              step={1}
              value={extraSugar}
              onChange={(e) => setExtraSugar(Number(e.target.value))}
              className="w-full accent-teal-600"
            />
            <div className="flex flex-wrap gap-2">
              {[5, 10, 15, 25, 35].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setExtraSugar(preset)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    extraSugar === preset
                      ? "border-violet-600 bg-violet-600 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  }`}
                >
                  +{preset}g
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="pie-limit-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              {labels.limitLabel}
            </label>
            <input
              id="pie-limit-input"
              type="number"
              min={1}
              max={200}
              value={customLimit}
              onChange={(e) => setCustomLimit(e.target.value)}
              className="tap-target w-32 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          {unknownSugarItems > 0 && (
            <p className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              <CircleHelp className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {unknownSugarItems} {labels.unknownWarn}
              </span>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
