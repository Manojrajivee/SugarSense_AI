import { useEffect, useState } from "react";
import {
  Brain,
  CalendarDays,
  Camera,
  ClipboardList,
  Flame,
  Plus,
  Settings,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { SugarMeterCard } from "../../components/dashboard/SugarMeterCard";
import { SugarPieChart } from "../../components/dashboard/SugarPieChart";
import { useAuth } from "../../contexts/AuthContext";
import { usePreferences } from "../../contexts/PreferencesContext";
import { advancedService } from "../../services/advanced.service";
import {
  dailyFeaturesService,
  type HabitStreaksView,
} from "../../services/dailyFeatures.service";
import { profileService } from "../../services/profile.service";
import { trackingService } from "../../services/tracking.service";
import type {
  DailySummaryView,
  FoodLogView,
  MeProfileResponse,
} from "../../types/api";

export function DashboardPage() {
  const { user } = useAuth();
  const { t, language } = usePreferences();
  const [profileData, setProfileData] = useState<MeProfileResponse | null>(null);
  const [summary, setSummary] = useState<DailySummaryView | null>(null);
  const [recentLogs, setRecentLogs] = useState<FoodLogView[]>([]);
  const [streaks, setStreaks] = useState<HabitStreaksView | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [explaining, setExplaining] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await profileService.getMe();
        if (active && res.data) {
          setProfileData(res.data);
          if (res.data.profileCompleted) {
            const [sumRes, logsRes, streakRes] = await Promise.all([
              trackingService.getSummary(res.data.localDateToday),
              trackingService.getLogs(res.data.localDateToday),
              dailyFeaturesService.getStreaks(),
            ]);
            if (active && sumRes.data) setSummary(sumRes.data);
            if (active && logsRes.data) setRecentLogs(logsRes.data.slice(0, 4));
            if (active && streakRes.data) setStreaks(streakRes.data);
          }
        }
      } catch {
        // Safe empty state when offline.
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleExplain() {
    setExplaining(true);
    try {
      const res = await advancedService.explainDaily(
        language,
        profileData?.localDateToday
      );
      if (res.data) setExplanation(res.data.explanation);
    } catch {
      setExplanation(t.auth.backendRequired);
    } finally {
      setExplaining(false);
    }
  }

  const displayName =
    profileData?.profile?.fullName ??
    (user?.isGuest ? t.auth.guestBadge : (user?.email ?? user?.phoneNumber ?? ""));

  const knownAddedOrFree = summary
    ? Number(summary.freeSugarG) > 0
      ? Number(summary.freeSugarG)
      : Number(summary.addedSugarG)
    : 0;
  const limitG = summary?.guidelineMaxG ? Number(summary.guidelineMaxG) : null;
  const ringPct =
    limitG && limitG > 0
      ? Math.min(100, Math.round((knownAddedOrFree / limitG) * 100))
      : 0;
  const ringRadius = 66;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDash = (ringPct / 100) * ringCircumference;
  const remainingG = limitG !== null ? Math.max(0, limitG - knownAddedOrFree) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-7 px-4 py-7 sm:px-6">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            {t.dashboard.greeting}, {displayName}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 shadow-xs border border-slate-200 dark:border-slate-800 dark:bg-slate-900">
              <CalendarDays className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
              {profileData?.localDateToday ?? new Date().toISOString().slice(0, 10)}
              {profileData?.profile?.timezone ? ` · ${profileData.profile.timezone}` : ""}
            </span>
            <span className="rounded-full bg-teal-50 px-3 py-1 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
              {t.dashboard.ageCategory}: {profileData?.ageCategory ?? "UNKNOWN"}
            </span>
          </div>
        </div>

        <Link
          to="/onboarding"
          className="tap-target inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
          {t.dashboard.editProfile}
        </Link>
      </header>

      {profileData && !profileData.profileCompleted && (
        <aside className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          <p className="max-w-xl text-sm font-medium">
            {t.dashboard.completeProfileBanner}
          </p>
          <Link
            to="/onboarding"
            className="tap-target inline-flex items-center rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
          >
            {t.dashboard.completeProfileCta}
          </Link>
        </aside>
      )}

      {/* Hero Circular Sugar Balance Card + Side Stats */}
      <section className="easy-border rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto_1fr]">
          {/* Left Quick Stats */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t.appShell.homeHero.loggedToday}
              </p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                {summary?.loggedItemsCount ?? 0}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {t.appShell.homeHero.guidelineRef}
              </p>
              <p className="mt-1 text-xl font-extrabold text-teal-700 dark:text-teal-300">
                {limitG !== null ? `${limitG} g` : t.appShell.homeHero.noLimitSet}
              </p>
            </div>
          </div>

          {/* Center Hero Ring */}
          <div className="flex flex-col items-center">
            <div className="relative h-48 w-48">
              <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
                <circle
                  cx="90"
                  cy="90"
                  r={ringRadius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="16"
                  className="dark:stroke-slate-800"
                />
                <circle
                  cx="90"
                  cy="90"
                  r={ringRadius}
                  fill="none"
                  stroke={ringPct > 100 ? "#e11d48" : "#0d9488"}
                  strokeWidth="16"
                  strokeLinecap="round"
                  strokeDasharray={`${ringDash} ${ringCircumference}`}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {summary && summary.loggedItemsCount > 0
                    ? `${knownAddedOrFree.toFixed(1)}g`
                    : t.dashboard.unknownValue}
                </span>
                <span className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {t.appShell.homeHero.sugarBalance}
                </span>
              </div>
            </div>

            {limitG !== null && (
              <p className="mt-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {ringPct}% {t.appShell.homeHero.used} ·{" "}
                {remainingG !== null ? `${remainingG.toFixed(1)} g ${t.appShell.homeHero.left}` : ""}
              </p>
            )}

            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              <Link
                to="/scanner"
                className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                {t.bottomNav.quickScan}
              </Link>
              <Link
                to="/track"
                className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {t.appShell.addFood}
              </Link>
            </div>
          </div>

          {/* Right Quick Stats */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
            <div className="rounded-2xl border border-amber-200/70 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/25">
              <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                {t.appShell.homeHero.unknownItems}
              </p>
              <p className="mt-1 text-2xl font-extrabold text-amber-900 dark:text-amber-200">
                {summary?.unknownSugarItems ?? 0}
              </p>
            </div>
            <Link
              to="/assistant"
              className="tap-target flex items-center justify-center gap-2 rounded-2xl border border-teal-200 bg-teal-50/80 p-4 text-sm font-bold text-teal-800 hover:bg-teal-100 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-300"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              {t.bottomNav.askCta}
            </Link>
          </div>
        </div>
      </section>

      {/* Two Sugar Meters */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            {t.dashboard.metersTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.dashboard.unknownNote}
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <SugarMeterCard
            title={t.dashboard.totalSugarTitle}
            description={t.dashboard.totalSugarDesc}
            consumedGrams={summary && summary.loggedItemsCount > 0 ? Number(summary.totalSugarG) : null}
            limitGrams={null}
            unknownLabel={t.dashboard.unknownValue}
            statusNote={
              summary && summary.loggedItemsCount > 0
                ? `${summary.loggedItemsCount} logged item(s) today`
                : t.dashboard.noLogsYet
            }
            tone="teal"
          />
          <SugarMeterCard
            title={t.dashboard.addedSugarTitle}
            description={t.dashboard.addedSugarDesc}
            consumedGrams={
              summary && summary.loggedItemsCount > 0 && summary.unknownSugarItems < summary.loggedItemsCount
                ? knownAddedOrFree
                : null
            }
            limitGrams={limitG}
            unknownLabel={t.dashboard.unknownValue}
            statusNote={
              summary && summary.unknownSugarItems > 0
                ? `${summary.unknownSugarItems} item(s) have Unknown added/free sugar.`
                : summary?.guidelineMaxG
                  ? `Guideline: ${summary.guidelineMaxG} g (${summary.guidelineSource ?? ""} ${summary.guidelineVersion ?? ""})`
                  : t.dashboard.guidelinePending
            }
            tone="amber"
          />
        </div>
      </section>

      {/* Know Your Portion Highlight Card */}
      <section className="easy-border flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-teal-200 bg-gradient-to-r from-teal-50/80 to-emerald-50/50 p-6 shadow-sm dark:border-teal-900/60 dark:from-teal-950/30 dark:to-emerald-950/20">
        <div className="max-w-xl space-y-1">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            {t.portion.title}
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {t.portion.subtitle}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.portion.dashboardNote}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/scanner"
            className="tap-target inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            {t.portion.scanToCheck}
          </Link>
          <Link
            to="/discover/compare"
            className="tap-target inline-flex items-center rounded-xl border border-teal-600 bg-white px-4 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-50 dark:border-teal-500 dark:bg-slate-900 dark:text-teal-300"
          >
            {t.portion.compareProducts}
          </Link>
        </div>
      </section>

      {/* Recently Logged + Grounded Insight */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="easy-border rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <ClipboardList className="h-5 w-5 text-teal-600" aria-hidden="true" />
              {t.appShell.homeHero.recentlyLogged}
            </h2>
            <Link
              to="/track"
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              {t.appShell.homeHero.viewAll}
            </Link>
          </div>
          {recentLogs.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              {t.dashboard.noLogsYet}
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {recentLogs.map((log) => (
                <li key={log.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">
                      {log.productName}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {log.consumedQuantity} {log.quantityUnit}
                      {log.mealType ? ` · ${log.mealType}` : ""}
                    </p>
                  </div>
                  <span className="font-bold text-teal-700 dark:text-teal-300">
                    {log.totalSugarG !== null ? `${log.totalSugarG} g` : t.dashboard.unknownValue}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="easy-border flex flex-col justify-between rounded-3xl border border-teal-200 bg-teal-50/40 p-6 dark:border-teal-900/60 dark:bg-teal-950/20">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Brain className="h-5 w-5 text-teal-600" aria-hidden="true" />
                {t.appShell.assistantTitle} ({language.toUpperCase()})
              </h2>
              <button
                type="button"
                disabled={explaining}
                onClick={() => void handleExplain()}
                className="tap-target rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
              >
                {explaining ? t.auth.working : t.appShell.assistantPrompts[0]}
              </button>
            </div>
            {explanation ? (
              <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                {explanation}
              </p>
            ) : (
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                {t.appShell.assistantSubtitle}
              </p>
            )}
          </div>
          <Link
            to="/assistant"
            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {t.bottomNav.askCta} →
          </Link>
        </section>
      </div>

      {/* Interactive Pie Chart & What-If Calculator */}
      <SugarPieChart
        totalSugarG={summary ? Number(summary.totalSugarG) : 0}
        addedOrFreeSugarG={knownAddedOrFree}
        guidelineMaxG={limitG}
        unknownSugarItems={summary?.unknownSugarItems ?? 0}
        loggedItemsCount={summary?.loggedItemsCount ?? 0}
        labels={t.pieChart}
      />

      {streaks && (
        <section className="easy-border flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {streaks.dailyLoggingStreak} day logging streak · {streaks.labelCheckStreak} day label checks
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {streaks.encouragement} ({streaks.activeDaysLast14}/14 active days)
              </p>
            </div>
          </div>
          <Link
            to="/reminders"
            className="tap-target rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300"
          >
            Reminders
          </Link>
        </section>
      )}
    </div>
  );
}
