import { CircleHelp, ShieldCheck } from "lucide-react";
import { usePreferences } from "../../contexts/PreferencesContext";

export function SugarMeterPreview() {
  const { t } = usePreferences();

  return (
    <div
      className="easy-border rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900"
      aria-label={t.preview.cardLabel}
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          {t.preview.cardLabel}
        </span>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {t.preview.totalTitle}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {t.preview.totalSubtitle}
              </p>
            </div>
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {t.preview.totalValue}
            </span>
          </div>
          <div
            className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
            role="progressbar"
            aria-valuenow={62}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t.preview.totalTitle}
          >
            <div className="h-full w-[62%] rounded-full bg-teal-600 dark:bg-teal-500" />
          </div>
          <p className="mt-2 text-xs font-medium text-teal-700 dark:text-teal-400">
            {t.preview.totalNote}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/25">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {t.preview.addedTitle}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {t.preview.addedSubtitle}
              </p>
            </div>
            <span className="text-2xl font-bold text-amber-700 dark:text-amber-300">
              {t.preview.addedValue}
            </span>
          </div>
          <div
            className="mt-3 h-3 w-full overflow-hidden rounded-full bg-amber-200/70 dark:bg-amber-950"
            role="progressbar"
            aria-valuenow={45}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t.preview.addedTitle}
          >
            <div className="h-full w-[45%] rounded-full bg-amber-500" />
          </div>
          <p className="mt-2 text-xs font-medium text-amber-800 dark:text-amber-300">
            {t.preview.addedLimit}
          </p>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 p-3.5 dark:border-slate-700 dark:bg-slate-800/40">
          <CircleHelp
            className="mt-0.5 h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400"
            aria-hidden="true"
          />
          <div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {t.preview.unknownBadge}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {t.preview.unknownDesc}
            </p>
          </div>
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
        {t.preview.footnote}
      </p>
    </div>
  );
}
