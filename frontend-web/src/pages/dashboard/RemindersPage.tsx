import { useCallback, useEffect, useState } from "react";
import { AlertCircle, ArrowLeft, Bell, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import {
  dailyFeaturesService,
  type ReminderView,
} from "../../services/dailyFeatures.service";

const REMINDER_META: {
  type: ReminderView["reminderType"];
  en: string;
  ta: string;
  defaultTime: string;
}[] = [
  { type: "DAILY_LOGGING", en: "Daily food tracking", ta: "தினசரி உணவுப் பதிவு", defaultTime: "20:00" },
  { type: "CHECK_LABELS", en: "Check nutrition labels", ta: "ஊட்டச்சத்து லேபிளைச் சரிபார்", defaultTime: "12:30" },
  { type: "DAILY_REVIEW", en: "Review daily sugar balance", ta: "தினசரி சர்க்கரை சுருக்கம்", defaultTime: "21:00" },
  { type: "WEEKLY_REPORT", en: "Weekly nutrition report", ta: "வாராந்திர அறிக்கை", defaultTime: "10:00" },
  { type: "PERSONAL_GOAL", en: "Personal goal check-in", ta: "தனிப்பட்ட இலக்கு நினைவூட்டல்", defaultTime: "18:00" },
];

export function RemindersPage() {
  const { t, language } = usePreferences();
  const [items, setItems] = useState<Map<string, ReminderView>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [savedType, setSavedType] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await dailyFeaturesService.listReminders();
      const map = new Map<string, ReminderView>();
      (res.data ?? []).forEach((r) => map.set(r.reminderType, r));
      setItems(map);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
    }
  }, [t.auth.backendRequired]);

  useEffect(() => {
    void load();
  }, [load]);

  async function save(
    type: ReminderView["reminderType"],
    enabled: boolean,
    reminderTime: string
  ) {
    setError(null);
    setSavedType(null);
    try {
      const res = await dailyFeaturesService.saveReminder({
        reminderType: type,
        enabled,
        reminderTime,
      });
      if (res.data) {
        setItems((prev) => {
          const next = new Map(prev);
          next.set(type, res.data!);
          return next;
        });
        setSavedType(type);
      }
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <Link to="/profile" className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.bottomNav.profile}
        </Link>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          <Bell className="h-6 w-6 text-teal-600" aria-hidden="true" />
          {language === "ta" ? "தினசரி நினைவூட்டல்கள்" : "Smart Daily Reminders"}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {language === "ta"
            ? "உங்கள் நேர மண்டலத்திற்கேற்ப மென்மையான நினைவூட்டல்களை அமைக்கவும்."
            : "Configure gentle reminders aligned to your profile timezone (at most one per category)."}
        </p>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-3">
        {REMINDER_META.map((meta) => {
          const current = items.get(meta.type);
          const enabled = current?.enabled ?? false;
          const time = current?.reminderTime ?? meta.defaultTime;
          return (
            <div
              key={meta.type}
              className="easy-border flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <label className="flex items-center gap-3 text-sm font-semibold text-slate-900 dark:text-white">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => void save(meta.type, e.target.checked, time)}
                  className="h-4 w-4 accent-teal-600"
                />
                <span>{language === "ta" ? meta.ta : meta.en}</span>
                {savedType === meta.type && (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                )}
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => void save(meta.type, enabled, e.target.value)}
                className="tap-target rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
