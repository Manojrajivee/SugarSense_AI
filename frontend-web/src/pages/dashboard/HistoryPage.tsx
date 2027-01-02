import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, Printer, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import { trackingService } from "../../services/tracking.service";
import type { FoodLogView, WeeklyReportResponse } from "../../types/api";

export function HistoryPage() {
  const { t } = usePreferences();
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [logs, setLogs] = useState<FoodLogView[]>([]);
  const [weekly, setWeekly] = useState<WeeklyReportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (selectedDate: string) => {
    setError(null);
    try {
      const [logsRes, weeklyRes] = await Promise.all([
        trackingService.getLogs(selectedDate),
        trackingService.getWeeklyReport(),
      ]);
      setLogs(logsRes.data ?? []);
      setWeekly(weeklyRes.data ?? null);
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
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
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
    }
  }

  const maxDaySugar = Math.max(
    10,
    ...(weekly?.days.map((d) => Number(d.totalSugarG)) ?? [10])
  );

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t.scanner.backDashboard}
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            Food History & Weekly Report
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="tap-target rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={() => window.print()}
            className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Download / Print PDF
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {weekly && (
        <section className="easy-border rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              7-Day Total Sugar ({weekly.startDate} to {weekly.endDate})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Avg: {Number(weekly.averageDailyTotalSugarG).toFixed(1)} g/day · TZ: {weekly.timezone}
            </p>
          </div>
          <div className="mt-5 grid grid-cols-7 gap-2 items-end h-32">
            {weekly.days.map((d) => {
              const pct = Math.min(100, Math.round((Number(d.totalSugarG) / maxDaySugar) * 100));
              return (
                <div key={d.localDate} className="flex h-full flex-col items-center justify-end gap-1">
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    {Number(d.totalSugarG).toFixed(0)}g
                  </span>
                  <div className="flex w-full flex-1 items-end rounded-t-lg bg-slate-100 dark:bg-slate-800">
                    <div
                      className="w-full rounded-t-lg bg-teal-600 dark:bg-teal-500"
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500">{d.localDate.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Logged Snapshots ({date})
        </h2>
        {logs.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            No food logs recorded for this date.
          </p>
        ) : (
          logs.map((log) => (
            <article
              key={log.id}
              className="easy-border flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  {log.productName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {log.consumedQuantity} {log.quantityUnit}
                  {log.mealType ? ` · ${log.mealType}` : ""} · Total:{" "}
                  {log.totalSugarG !== null ? `${log.totalSugarG} g` : t.scanner.unknown} · Added:{" "}
                  {log.addedSugarG !== null ? `${log.addedSugarG} g` : t.scanner.unknown}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleDelete(log.id)}
                className="tap-target inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete
              </button>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
