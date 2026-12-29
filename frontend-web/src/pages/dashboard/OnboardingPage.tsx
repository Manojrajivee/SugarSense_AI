import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import { profileService } from "../../services/profile.service";

const COMMON_TIMEZONES = [
  { value: "Asia/Kolkata", label: "India Standard Time (IST, UTC+05:30) — Asia/Kolkata" },
  { value: "Asia/Colombo", label: "Sri Lanka Time (IST, UTC+05:30) — Asia/Colombo" },
  { value: "Asia/Dubai", label: "Gulf Standard Time (GST, UTC+04:00) — Asia/Dubai" },
  { value: "Asia/Singapore", label: "Singapore Time (SGT, UTC+08:00) — Asia/Singapore" },
  { value: "Europe/London", label: "United Kingdom (GMT/BST) — Europe/London" },
  { value: "America/New_York", label: "US Eastern Time (ET) — America/New_York" },
  { value: "America/Los_Angeles", label: "US Pacific Time (PT) — America/Los_Angeles" },
  { value: "UTC", label: "Coordinated Universal Time (UTC+00:00)" },
];

export function OnboardingPage() {
  const { t, easyMode, toggleEasyMode, language, setLanguage, theme } =
    usePreferences();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [sex, setSex] = useState("");
  const [activityLevel, setActivityLevel] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [voiceEnabled, setVoiceEnabled] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await profileService.getMe();
        if (active && res.data?.profile) {
          const p = res.data.profile;
          setFullName(p.fullName);
          setDateOfBirth(p.dateOfBirth ?? "");
          setSex(p.sex ?? "");
          setActivityLevel(p.activityLevel ?? "");
          setHeightCm(p.heightCm != null ? String(p.heightCm) : "");
          setWeightKg(p.weightKg != null ? String(p.weightKg) : "");
          setTimezone(p.timezone);
          setVoiceEnabled(res.data.preferences.voiceEnabled);
        }
      } catch {
        // Offline or first time — keep clean defaults.
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!fullName.trim()) {
      setError(t.onboarding.nameRequired);
      return;
    }

    setSaving(true);
    try {
      await profileService.upsertMe({
        fullName: fullName.trim(),
        dateOfBirth: dateOfBirth || null,
        sex: sex || null,
        heightCm: heightCm ? Number(heightCm) : null,
        weightKg: weightKg ? Number(weightKg) : null,
        activityLevel: activityLevel || null,
        timezone,
      });

      await profileService.updatePreferences({
        preferredLanguage: language,
        easyMode,
        voiceEnabled,
        theme: theme === "dark" ? "DARK" : "LIGHT",
      });

      setNotice(t.onboarding.savedOk);
      navigate("/dashboard");
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center text-sm text-slate-600 dark:text-slate-300">
        {t.auth.working}
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="easy-border rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9 dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
          {t.onboarding.eyebrow}
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          {t.onboarding.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {t.onboarding.subtitle}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-3 text-sm text-teal-900 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-200"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-5" noValidate>
          <div className="space-y-1.5">
            <label htmlFor="ob-name" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              {t.onboarding.fullName}
            </label>
            <input
              id="ob-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="tap-target w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="ob-dob" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                {t.onboarding.dob}
              </label>
              <input
                id="ob-dob"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="tap-target w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.onboarding.dobHint}
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ob-tz" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                {t.onboarding.timezone}
              </label>
              <select
                id="ob-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="tap-target w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {COMMON_TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="ob-sex" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                {t.onboarding.sex}
              </label>
              <select
                id="ob-sex"
                value={sex}
                onChange={(e) => setSex(e.target.value)}
                className="tap-target w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="">—</option>
                <option value="FEMALE">Female</option>
                <option value="MALE">Male</option>
                <option value="OTHER">Other</option>
                <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ob-activity" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                {t.onboarding.activity}
              </label>
              <select
                id="ob-activity"
                value={activityLevel}
                onChange={(e) => setActivityLevel(e.target.value)}
                className="tap-target w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="">—</option>
                <option value="SEDENTARY">Sedentary</option>
                <option value="LIGHT">Light</option>
                <option value="MODERATE">Moderate</option>
                <option value="ACTIVE">Active</option>
                <option value="VERY_ACTIVE">Very Active</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="ob-height" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                {t.onboarding.height}
              </label>
              <input
                id="ob-height"
                type="number"
                step="0.1"
                min="30"
                max="300"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="tap-target w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ob-weight" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                {t.onboarding.weight}
              </label>
              <input
                id="ob-weight"
                type="number"
                step="0.1"
                min="1"
                max="500"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="tap-target w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.onboarding.preferencesTitle}
            </h2>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLanguage("en")}
                className={`tap-target rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  language === "en"
                    ? "border-teal-600 bg-teal-600 text-white"
                    : "border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-200"
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage("ta")}
                className={`tap-target rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  language === "ta"
                    ? "border-teal-600 bg-teal-600 text-white"
                    : "border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-200"
                }`}
              >
                தமிழ்
              </button>
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={easyMode}
                onChange={toggleEasyMode}
                className="h-4 w-4 accent-teal-600"
              />
              <span>{t.onboarding.easyModeToggle}</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={voiceEnabled}
                onChange={(e) => setVoiceEnabled(e.target.checked)}
                className="h-4 w-4 accent-teal-600"
              />
              <span>{t.onboarding.voiceToggle}</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="tap-target w-full rounded-xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
          >
            {saving ? t.onboarding.saving : t.onboarding.saveButton}
          </button>
        </form>
      </div>
    </section>
  );
}
