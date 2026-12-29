import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, Dumbbell } from "lucide-react";
import { Link } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import {
  advancedService,
  type MacroSummaryView,
} from "../../services/advanced.service";

export function GymPage() {
  const { t } = usePreferences();
  const [fitnessGoal, setFitnessGoal] = useState("MAINTENANCE");
  const [targetCalories, setTargetCalories] = useState("2000");
  const [targetProtein, setTargetProtein] = useState("100");
  const [targetCarbs, setTargetCarbs] = useState("220");
  const [targetFat, setTargetFat] = useState("65");
  const [targetSugar, setTargetSugar] = useState("35");
  const [macros, setMacros] = useState<MacroSummaryView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [profileRes, macrosRes] = await Promise.all([
        advancedService.getGymProfile(),
        advancedService.getDailyMacros(),
      ]);
      if (profileRes.data) {
        setFitnessGoal(profileRes.data.fitnessGoal);
        if (profileRes.data.targetCalories != null) setTargetCalories(String(profileRes.data.targetCalories));
        if (profileRes.data.targetProteinG != null) setTargetProtein(String(profileRes.data.targetProteinG));
        if (profileRes.data.targetCarbsG != null) setTargetCarbs(String(profileRes.data.targetCarbsG));
        if (profileRes.data.targetFatG != null) setTargetFat(String(profileRes.data.targetFatG));
        if (profileRes.data.targetSugarG != null) setTargetSugar(String(profileRes.data.targetSugarG));
      }
      if (macrosRes.data) setMacros(macrosRes.data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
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
      await advancedService.saveGymProfile({
        fitnessGoal,
        targetCalories: Number(targetCalories) || null,
        targetProteinG: Number(targetProtein) || null,
        targetCarbsG: Number(targetCarbs) || null,
        targetFatG: Number(targetFat) || null,
        targetSugarG: Number(targetSugar) || null,
        enabled: true,
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div className="space-y-2">
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.scanner.backDashboard}
        </Link>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          <Dumbbell className="h-6 w-6 text-teal-600" aria-hidden="true" />
          Gym Nutrition Mode
        </h1>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {macros && (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Calories", `${Number(macros.totalCalories).toFixed(0)} kcal`, targetCalories],
            ["Protein", `${Number(macros.proteinG).toFixed(1)} g`, `${targetProtein} g`],
            ["Carbs", `${Number(macros.carbohydratesG).toFixed(1)} g`, `${targetCarbs} g`],
            ["Fat", `${Number(macros.fatG).toFixed(1)} g`, `${targetFat} g`],
            ["Total Sugar", `${Number(macros.totalSugarG).toFixed(1)} g`, `${targetSugar} g`],
            ["Added Sugar", `${Number(macros.addedSugarG).toFixed(1)} g`, "Known"],
            ["Free Sugar", `${Number(macros.freeSugarG).toFixed(1)} g`, "Known"],
          ].map(([label, val, target]) => (
            <div key={label} className="easy-border rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{val}</p>
              <p className="mt-1 text-xs text-slate-500">Target: {target}</p>
            </div>
          ))}
        </section>
      )}

      <form onSubmit={(e) => void handleSave(e)} className="easy-border space-y-4 rounded-3xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Macro Targets</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <select value={fitnessGoal} onChange={(e) => setFitnessGoal(e.target.value)} className="tap-target rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white">
            <option value="FAT_LOSS">Fat Loss</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="MUSCLE_GAIN">Muscle Gain</option>
            <option value="ENDURANCE">Endurance</option>
          </select>
          <input type="number" value={targetCalories} onChange={(e) => setTargetCalories(e.target.value)} placeholder="Calories" className="tap-target rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
          <input type="number" value={targetProtein} onChange={(e) => setTargetProtein(e.target.value)} placeholder="Protein (g)" className="tap-target rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
          <input type="number" value={targetCarbs} onChange={(e) => setTargetCarbs(e.target.value)} placeholder="Carbs (g)" className="tap-target rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
          <input type="number" value={targetFat} onChange={(e) => setTargetFat(e.target.value)} placeholder="Fat (g)" className="tap-target rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
          <input type="number" value={targetSugar} onChange={(e) => setTargetSugar(e.target.value)} placeholder="Sugar limit (g)" className="tap-target rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
        </div>
        <button type="submit" disabled={saving} className="tap-target rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60">
          {saving ? "Saving..." : "Save Gym Profile"}
        </button>
      </form>
    </div>
  );
}
