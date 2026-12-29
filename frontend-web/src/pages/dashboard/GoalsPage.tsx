import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, Target } from "lucide-react";
import { Link } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import { trackingService } from "../../services/tracking.service";
import type { GoalView } from "../../types/api";

const GOAL_TYPES = [
  "FREE_SUGAR",
  "ADDED_SUGAR",
  "TOTAL_SUGAR",
  "CALORIES",
  "PROTEIN",
  "CARBS",
  "FAT",
];

export function GoalsPage() {
  const { t } = usePreferences();
  const [goals, setGoals] = useState<GoalView[]>([]);
  const [goalType, setGoalType] = useState("FREE_SUGAR");
  const [targetValue, setTargetValue] = useState("25");
  const [unit, setUnit] = useState("g");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await trackingService.getGoals();
      setGoals(res.data ?? []);
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
    }
  }, [t.auth.backendRequired]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await trackingService.upsertGoal({
        goalType,
        targetValue: Number(targetValue),
        unit: goalType === "CALORIES" ? "kcal" : unit,
      });
      await load();
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6">
      <div className="space-y-2">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.scanner.backDashboard}
        </Link>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          Daily Goals
        </h1>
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

      <form
        onSubmit={(e) => void handleSave(e)}
        className="easy-border grid gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900"
      >
        <select
          value={goalType}
          onChange={(e) => {
            setGoalType(e.target.value);
            setUnit(e.target.value === "CALORIES" ? "kcal" : "g");
          }}
          className="tap-target rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        >
          {GOAL_TYPES.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
        <input
          type="number"
          min="0"
          step="0.5"
          value={targetValue}
          onChange={(e) => setTargetValue(e.target.value)}
          className="tap-target rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
        <button
          type="submit"
          disabled={saving}
          className="tap-target rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save goal"}
        </button>
      </form>

      <section className="space-y-3">
        {goals.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            No custom goals saved yet.
          </p>
        ) : (
          goals.map((g) => (
            <div
              key={g.id}
              className="easy-border flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="flex items-center gap-2 font-semibold text-slate-900 dark:text-white">
                <Target className="h-4 w-4 text-teal-600" aria-hidden="true" />
                {g.goalType}
              </span>
              <span className="font-bold text-teal-700 dark:text-teal-300">
                {g.targetValue} {g.unit}
              </span>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
