import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Dumbbell,
  History,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import { trackingService } from "../../services/tracking.service";
import type { FoodLogView } from "../../types/api";

const MEAL_GROUPS = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const;

export function TrackPage() {
  const { t } = usePreferences();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [logs, setLogs] = useState<FoodLogView[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (selectedDate: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await trackingService.getLogs(selectedDate);
      setLogs(res.data ?? []);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
    } finally {
      setLoading(false);
    }
  }, [t.auth.backendRequired]);

  useEffect(() => {
    void load(date);
  }, [date, load]);

  async function handleDelete(id: string) {
    try {
      await trackingService.deleteLog(id);
      await load(date);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            {t.appShell.trackTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {t.appShell.trackSubtitle}
          </p>
        </div>

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="tap-target rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />
      </header>

      <div className="flex flex-wrap gap-2">
        <Link to="/history" className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          <History className="h-4 w-4 text-teal-600" aria-hidden="true" />
          {t.appShell.profileSections.history}
        </Link>
        <Link to="/goals" className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          <Target className="h-4 w-4 text-teal-600" aria-hidden="true" />
          {t.appShell.profileSections.goals}
        </Link>
        <Link to="/gym" className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
          <Dumbbell className="h-4 w-4 text-teal-600" aria-hidden="true" />
          {t.appShell.profileSections.gym}
        </Link>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {MEAL_GROUPS.map((m) => (
            <div key={m} className="h-28 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {MEAL_GROUPS.map((meal) => {
            const mealLogs = logs.filter((l) =>
              meal === "SNACK"
                ? !l.mealType || l.mealType === "SNACK" || l.mealType === "PRE_WORKOUT" || l.mealType === "POST_WORKOUT"
                : l.mealType === meal
            );
            return (
              <section
                key={meal}
                className="easy-border flex flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {t.appShell.meals[meal]}
                  </h2>
                  <Link
                    to="/scanner"
                    className="tap-target inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:bg-teal-950/70 dark:text-teal-300"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.appShell.addFood}
                  </Link>
                </div>

                {mealLogs.length === 0 ? (
                  <p className="py-5 text-sm text-slate-500 dark:text-slate-400">
                    {t.appShell.noMealLogs}
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                    {mealLogs.map((log) => (
                      <li key={log.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                            {log.productName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {log.consumedQuantity} {log.quantityUnit} · {log.totalSugarG !== null ? `${log.totalSugarG} g` : t.scanner.unknown}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDelete(log.id)}
                          aria-label={`Delete ${log.productName}`}
                          className="tap-target rounded-lg p-2 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
