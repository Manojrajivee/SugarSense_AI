import { useEffect, useState } from "react";
import {
  Brain,
  CalendarDays,
  Camera,
  Dumbbell,
  History,
  Settings,
  Target,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { SugarMeterCard } from "../../components/dashboard/SugarMeterCard";
import { SugarPieChart } from "../../components/dashboard/SugarPieChart";
import { useAuth } from "../../contexts/AuthContext";
import { usePreferences } from "../../contexts/PreferencesContext";
import { advancedService } from "../../services/advanced.service";
import { profileService } from "../../services/profile.service";
import { trackingService } from "../../services/tracking.service";
import type { DailySummaryView, MeProfileResponse } from "../../types/api";

export function DashboardPage() {
  const { user } = useAuth();
  const { t, language } = usePreferences();
  const [profileData, setProfileData] = useState<MeProfileResponse | null>(null);
  const [summary, setSummary] = useState<DailySummaryView | null>(null);
  const [explanation, setExplanation] = useState<string | null>(null);
  const [explaining, setExplaining] = useState(false);

  async function handleExplain() {
    setExplaining(true);
    try {
      const res = await advancedService.explainDaily(language, profileData?.localDateToday);
      if (res.data) setExplanation(res.data.explanation);
    } catch {
      setExplanation(t.auth.backendRequired);
    } finally {
      setExplaining(false);
    }
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await profileService.getMe();
        if (active && res.data) {
          setProfileData(res.data);
          if (res.data.profileCompleted) {
            const sumRes = await trackingService.getSummary(res.data.localDateToday);
            if (active && sumRes.data) setSummary(sumRes.data);
          }
        }
      } catch {
        // Keep safe empty state if backend isn't reachable.
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const displayName =
    profileData?.profile?.fullName ??
    (user?.isGuest ? t.auth.guestBadge : (user?.email ?? user?.phoneNumber ?? ""));

  const quickActions = [
    { icon: Camera, to: "/scanner", ...t.dashboard.quickActions.scan },
    { icon: History, to: "/history", ...t.dashboard.quickActions.history },
    { icon: Target, to: "/goals", ...t.dashboard.quickActions.goals },
    { icon: Dumbbell, to: "/gym", ...t.dashboard.quickActions.gym },
    { icon: Users, to: "/family", ...t.dashboard.quickActions.family },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
            {t.dashboard.greeting}, {displayName}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 dark:bg-slate-800">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {t.dashboard.localDate}:{" "}
              {profileData?.localDateToday ?? new Date().toISOString().slice(0, 10)}
              {profileData?.profile?.timezone
                ? ` (${profileData.profile.timezone})`
                : ""}
            </span>
            <span className="rounded-full bg-teal-50 px-3 py-1 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
              {t.dashboard.ageCategory}: {profileData?.ageCategory ?? "UNKNOWN"}
            </span>
          </div>
        </div>

        <Link
          to="/onboarding"
          className="tap-target inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
          {t.dashboard.editProfile}
        </Link>
      </header>

      {profileData && !profileData.profileCompleted && (
        <aside className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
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

      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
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
                ? Number(summary.freeSugarG) > 0
                  ? Number(summary.freeSugarG)
                  : Number(summary.addedSugarG)
                : null
            }
            limitGrams={summary?.guidelineMaxG ? Number(summary.guidelineMaxG) : null}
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

      <SugarPieChart
        totalSugarG={summary ? Number(summary.totalSugarG) : 0}
        addedOrFreeSugarG={
          summary
            ? Number(summary.freeSugarG) > 0
              ? Number(summary.freeSugarG)
              : Number(summary.addedSugarG)
            : 0
        }
        guidelineMaxG={summary?.guidelineMaxG ? Number(summary.guidelineMaxG) : null}
        unknownSugarItems={summary?.unknownSugarItems ?? 0}
        loggedItemsCount={summary?.loggedItemsCount ?? 0}
        labels={t.pieChart}
      />

      <section className="easy-border rounded-3xl border border-teal-200 bg-teal-50/40 p-6 dark:border-teal-900/60 dark:bg-teal-950/20">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <Brain className="h-5 w-5 text-teal-600" aria-hidden="true" />
            Grounded Nutrition Summary ({language.toUpperCase()})
          </h2>
          <button
            type="button"
            disabled={explaining}
            onClick={() => void handleExplain()}
            className="tap-target rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
          >
            {explaining ? t.auth.working : "Explain my day"}
          </button>
        </div>
        {explanation && (
          <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            {explanation}
          </p>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {t.dashboard.quickActionsTitle}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {quickActions.map((item) => {
            const Icon = item.icon;
            const inner = (
              <>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {item.meta}
                </p>
              </>
            );
            return item.to ? (
              <Link
                key={item.title}
                to={item.to}
                className="easy-border rounded-2xl border border-teal-300 bg-white p-5 transition hover:border-teal-500 hover:shadow-sm dark:border-teal-800 dark:bg-slate-900"
              >
                {inner}
              </Link>
            ) : (
              <div
                key={item.title}
                className="easy-border rounded-2xl border border-slate-200 bg-white p-5 opacity-90 dark:border-slate-800 dark:bg-slate-900"
              >
                {inner}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
