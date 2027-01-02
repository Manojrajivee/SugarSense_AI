import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, TriangleAlert } from "lucide-react";
import { Link } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import {
  intelligenceService,
  type DetectionResult,
} from "../../services/intelligence.service";

const SAMPLE_INGREDIENTS =
  "Refined wheat flour, sugar, glucose syrup, palm oil, maltodextrin, invert sugar, dextrose, salt, honey";

export function IngredientDetectorPage() {
  const { t, language } = usePreferences();
  const [text, setText] = useState("");
  const [result, setResult] = useState<DetectionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleAnalyze(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setError(null);
    setBusy(true);
    try {
      const res = await intelligenceService.detectHiddenSugars(text);
      if (res.data) setResult(res.data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <Link to="/discover" className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.bottomNav.discover}
        </Link>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          <TriangleAlert className="h-6 w-6 text-amber-500" aria-hidden="true" />
          {language === "ta" ? "மறைந்த சர்க்கரை கண்டறிதல்" : "Hidden Sugar Ingredient Detector"}
        </h1>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleAnalyze(e)} className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <textarea
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste ingredient list from a food package..."
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={busy || !text.trim()} className="tap-target rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60">
            Analyze Ingredients
          </button>
          <button type="button" onClick={() => setText(SAMPLE_INGREDIENTS)} className="tap-target rounded-xl border border-dashed border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300">
            Load sample ingredients
          </button>
        </div>
      </form>

      {result && (
        <section className="space-y-4 rounded-3xl border border-amber-200 bg-amber-50/60 p-6 dark:border-amber-900/60 dark:bg-amber-950/20">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {result.detectedCount} sweetening ingredient(s) detected
          </h2>
          {result.detectedIngredients.map((item) => (
            <div key={item.ingredient} className="rounded-2xl border border-amber-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <p className="font-bold text-amber-700 dark:text-amber-300">{item.ingredient}</p>
              <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                {language === "ta" ? item.explanationTa : item.explanationEn}
              </p>
            </div>
          ))}
          <p className="text-xs font-medium text-amber-900 dark:text-amber-200">
            {language === "ta" ? result.disclaimerTa : result.disclaimerEn}
          </p>
        </section>
      )}
    </div>
  );
}
