import { useEffect, useState } from "react";
import {
  Accessibility,
  Camera,
  ClipboardList,
  Compass,
  Home,
  Languages,
  LogOut,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  Sun,
  UserCircle2,
  WifiOff,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { BottomNav } from "../components/common/BottomNav";
import { useAuth } from "../contexts/AuthContext";
import { usePreferences } from "../contexts/PreferencesContext";
import {
  flushOfflineLogs,
  getPendingOfflineLogs,
} from "../services/offlineQueue.service";

export function AppLayout() {
  const { t, easyMode, toggleEasyMode, toggleLanguage, theme, toggleTheme } =
    usePreferences();
  const { user, logout } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [pendingCount, setPendingCount] = useState(() => getPendingOfflineLogs().length);

  useEffect(() => {
    const onOnline = () => {
      setOnline(true);
      void flushOfflineLogs().then((res) => setPendingCount(res.remaining));
    };
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const navItems = [
    { to: "/dashboard", label: t.bottomNav.home, icon: Home },
    { to: "/scanner", label: t.bottomNav.scan, icon: Camera },
    { to: "/track", label: t.bottomNav.track, icon: ClipboardList },
    { to: "/discover", label: t.bottomNav.discover, icon: Compass },
    { to: "/assistant", label: t.bottomNav.assistant, icon: Sparkles },
    { to: "/profile", label: t.bottomNav.profile, icon: UserCircle2 },
  ];

  const onAssistantPage = location.pathname.startsWith("/assistant");

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <a href="#main-content" className="skip-link">
        {t.skipToContent}
      </a>

      {/* Desktop Collapsible Sidebar (all 6 primary destinations) */}
      <aside
        aria-label="Primary app navigation"
        className={`hidden shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-200 lg:sticky lg:top-0 lg:flex lg:h-screen dark:border-slate-800 dark:bg-slate-900 ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-4 dark:border-slate-800">
          <Link
            to="/dashboard"
            className="flex min-w-0 items-center gap-2.5 text-slate-900 no-underline dark:text-white"
          >
            <img
              src="/app-icon.png?v=2"
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-sm"
            />
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-base font-extrabold tracking-tight">
                  {t.brand}
                </p>
                <p className="truncate text-[10px] font-medium text-teal-700 dark:text-teal-400">
                  {t.taglineShort}
                </p>
              </div>
            )}
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `tap-target flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                    isActive
                      ? "bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                  } ${collapsed ? "justify-center px-2" : ""}`
                }
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-100 p-3 dark:border-slate-800">
          <div
            className={`flex gap-1.5 ${collapsed ? "flex-col items-center" : "flex-wrap"}`}
          >
            <button
              type="button"
              onClick={toggleEasyMode}
              aria-pressed={easyMode}
              title={t.nav.easyMode}
              className={`tap-target inline-flex items-center justify-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                easyMode
                  ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              <Accessibility className="h-4 w-4" aria-hidden="true" />
              {!collapsed && <span>{t.nav.easyMode}</span>}
            </button>
            <button
              type="button"
              onClick={toggleLanguage}
              title={t.nav.switchLanguage}
              className="tap-target inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              <Languages className="h-4 w-4" aria-hidden="true" />
              {!collapsed && <span>{t.nav.switchLanguage}</span>}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? t.nav.switchThemeLight : t.nav.switchThemeDark}
              className="tap-target inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => void logout()}
              title={t.auth.logout}
              className="tap-target inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span>{t.auth.logout}</span>}
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? t.bottomNav.expandSidebar : t.bottomNav.collapseSidebar}
              className="tap-target inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 py-2.5 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-950/90">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 text-slate-900 no-underline lg:hidden dark:text-white"
          >
            <img
              src="/app-icon.png?v=2"
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 rounded-lg object-cover"
            />
            <span className="text-base font-extrabold">{t.brand}</span>
          </Link>

          <p className="hidden text-xs font-medium text-slate-500 lg:block dark:text-slate-400">
            {t.taglineShort}
          </p>

          <div className="flex items-center gap-2">
            {(!online || pendingCount > 0) && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                <WifiOff className="h-3 w-3" aria-hidden="true" />
                {!online ? "Offline" : `${pendingCount} pending`}
              </span>
            )}
            <button
              type="button"
              onClick={toggleLanguage}
              className="tap-target inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 lg:hidden dark:border-slate-700 dark:text-slate-200"
            >
              <Languages className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.nav.switchLanguage}</span>
            </button>
            <Link
              to="/scanner"
              className="tap-target inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 sm:text-sm"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t.bottomNav.quickScan}</span>
            </Link>
            <Link
              to="/profile"
              className="hidden max-w-[160px] truncate rounded-full bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 sm:inline-block dark:bg-teal-950/70 dark:text-teal-300"
            >
              {user?.isGuest ? t.auth.guestBadge : (user?.email ?? user?.phoneNumber ?? t.bottomNav.profile)}
            </Link>
          </div>
        </header>

        <main id="main-content" className="flex-1 pb-24 lg:pb-10">
          <Outlet />
        </main>
      </div>

      {/* Prominent Mobile Floating AI Assistant Trigger */}
      {!onAssistantPage && (
        <Link
          to="/assistant"
          aria-label={t.bottomNav.askCta}
          className="fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-teal-600 to-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-teal-700/30 transition hover:scale-105 lg:hidden"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>{t.bottomNav.askCta}</span>
        </Link>
      )}

      <BottomNav />
    </div>
  );
}
