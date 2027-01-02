import {
  Accessibility,
  Bell,
  ChevronRight,
  Dumbbell,
  FileText,
  History,
  Languages,
  LogOut,
  Moon,
  Shield,
  Sun,
  Target,
  UserCog,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { usePreferences } from "../../contexts/PreferencesContext";

export function ProfilePage() {
  const { user, logout } = useAuth();
  const { t, easyMode, toggleEasyMode, toggleLanguage, theme, toggleTheme } =
    usePreferences();

  const links = [
    { to: "/onboarding", icon: UserCog, label: t.appShell.profileSections.personal },
    { to: "/goals", icon: Target, label: t.appShell.profileSections.goals },
    { to: "/reminders", icon: Bell, label: "Smart Daily Reminders" },
    { to: "/gym", icon: Dumbbell, label: t.appShell.profileSections.gym },
    { to: "/family", icon: Users, label: t.appShell.profileSections.family },
    { to: "/history", icon: History, label: t.appShell.profileSections.history },
    { to: "/privacy", icon: Shield, label: t.appShell.profileSections.privacy },
    { to: "/terms", icon: FileText, label: t.appShell.profileSections.terms },
    { to: "/disclaimer", icon: FileText, label: t.appShell.profileSections.disclaimer },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t.appShell.profileTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {user?.isGuest ? t.auth.guestBadge : (user?.email ?? user?.phoneNumber)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="tap-target inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {t.auth.logout}
        </button>
      </header>

      <section className="flex flex-wrap gap-3 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={toggleEasyMode}
          aria-pressed={easyMode}
          className={`tap-target inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold ${
            easyMode
              ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
              : "border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200"
          }`}
        >
          <Accessibility className="h-4 w-4" aria-hidden="true" />
          {t.nav.easyMode}: {easyMode ? "ON" : "OFF"}
        </button>
        <button
          type="button"
          onClick={toggleLanguage}
          className="tap-target inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
        >
          <Languages className="h-4 w-4" aria-hidden="true" />
          {t.nav.switchLanguage}
        </button>
        <button
          type="button"
          onClick={toggleTheme}
          className="tap-target inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {theme === "dark" ? t.nav.switchThemeLight : t.nav.switchThemeDark}
        </button>
      </section>

      <nav className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="tap-target flex items-center justify-between gap-3 px-5 py-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800/60"
            >
              <span className="flex items-center gap-3">
                <Icon className="h-5 w-5 text-teal-600 dark:text-teal-400" aria-hidden="true" />
                {item.label}
              </span>
              <ChevronRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
