import { useState } from "react";
import { Accessibility, Languages, LogOut, Menu, Moon, Sun, X } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { BottomNav } from "../components/common/BottomNav";
import { BrandLogo } from "../components/common/BrandLogo";
import { useAuth } from "../contexts/AuthContext";
import { usePreferences } from "../contexts/PreferencesContext";
import { useBackendHealth } from "../hooks/useBackendHealth";

export function PublicLayout() {
  const { t, easyMode, toggleEasyMode, toggleLanguage, theme, toggleTheme } =
    usePreferences();
  const { user, isAuthenticated, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const health = useBackendHealth();

  const navItems = [
    { to: isAuthenticated ? "/dashboard" : "/", label: t.nav.home, end: true },
    { to: "/features", label: t.nav.features, end: false },
    { to: "/guidelines", label: t.nav.guidelines, end: false },
    { to: "/faq", label: t.nav.faq, end: false },
  ];

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `tap-target inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? "bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300"
        : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main-content" className="skip-link">
        {t.skipToContent}
      </a>

      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <BrandLogo />

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={navLinkClass}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              onClick={toggleEasyMode}
              aria-pressed={easyMode}
              title={easyMode ? t.nav.easyModeOn : t.nav.easyMode}
              className={`tap-target inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                easyMode
                  ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              }`}
            >
              <Accessibility className="h-4 w-4" aria-hidden="true" />
              <span>{t.nav.easyMode}</span>
            </button>

            <button
              type="button"
              onClick={toggleLanguage}
              className="tap-target inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Languages className="h-4 w-4" aria-hidden="true" />
              <span>{t.nav.switchLanguage}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? t.nav.switchThemeLight : t.nav.switchThemeDark
              }
              className="tap-target inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {isAuthenticated && user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/dashboard"
                  className="tap-target inline-flex max-w-[160px] items-center truncate rounded-lg bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 dark:bg-teal-950/70 dark:text-teal-300"
                >
                  {user.isGuest ? t.auth.guestBadge : (user.email ?? user.phoneNumber)}
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="tap-target inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.auth.logout}</span>
                </button>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="tap-target inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {t.nav.login}
                </Link>
                <Link
                  to="/register"
                  className="tap-target inline-flex items-center rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
                >
                  {t.nav.getStarted}
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
            className="tap-target inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden dark:border-slate-700 dark:text-slate-200"
          >
            {menuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden dark:border-slate-800 dark:bg-slate-950">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMenuOpen(false)}
                  className={navLinkClass}
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={toggleEasyMode}
                aria-pressed={easyMode}
                className={`tap-target inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold ${
                  easyMode
                    ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
                    : "border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200"
                }`}
              >
                <Accessibility className="h-4 w-4" aria-hidden="true" />
                {t.nav.easyMode}
              </button>
              <button
                type="button"
                onClick={toggleLanguage}
                className="tap-target inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                <Languages className="h-4 w-4" aria-hidden="true" />
                {t.nav.switchLanguage}
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="tap-target inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                {theme === "dark" ? (
                  <>
                    <Sun className="h-4 w-4" aria-hidden="true" />
                    {t.nav.switchThemeLight}
                  </>
                ) : (
                  <>
                    <Moon className="h-4 w-4" aria-hidden="true" />
                    {t.nav.switchThemeDark}
                  </>
                )}
              </button>
            </div>

            {isAuthenticated && user ? (
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                <span className="truncate text-sm font-semibold text-teal-700 dark:text-teal-300">
                  {user.isGuest ? t.auth.guestBadge : (user.email ?? user.phoneNumber)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void logout();
                  }}
                  className="tap-target inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:text-slate-100"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  {t.auth.logout}
                </button>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="tap-target inline-flex items-center justify-center rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:text-slate-100"
                >
                  {t.nav.login}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="tap-target inline-flex items-center justify-center rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  {t.nav.getStarted}
                </Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main id="main-content" className={`flex-1 ${isAuthenticated ? "pb-20" : ""}`}>
        <Outlet />
      </main>

      <footer className={`border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 ${isAuthenticated ? "pb-20" : ""}`}>
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <BrandLogo />
            <p className="max-w-md text-sm text-slate-600 dark:text-slate-400">
              {t.footer.tagline}
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
              <span
                className={`h-2 w-2 rounded-full ${
                  health.status === "online"
                    ? "bg-emerald-500"
                    : health.status === "checking"
                      ? "bg-amber-400"
                      : "bg-slate-400"
                }`}
                aria-hidden="true"
              />
              <span>
                {t.footer.apiStatus}:{" "}
                {health.status === "online"
                  ? t.footer.apiOnline
                  : health.status === "checking"
                    ? t.footer.apiChecking
                    : t.footer.apiOffline}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.footer.product}
            </h2>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/features" className="hover:text-teal-700 dark:hover:text-teal-400">
                  {t.nav.features}
                </Link>
              </li>
              <li>
                <Link to="/guidelines" className="hover:text-teal-700 dark:hover:text-teal-400">
                  {t.nav.guidelines}
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-teal-700 dark:hover:text-teal-400">
                  {t.nav.faq}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.footer.legal}
            </h2>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/terms" className="hover:text-teal-700 dark:hover:text-teal-400">
                  {t.footer.terms}
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-teal-700 dark:hover:text-teal-400">
                  {t.footer.privacy}
                </Link>
              </li>
              <li>
                <Link to="/disclaimer" className="hover:text-teal-700 dark:hover:text-teal-400">
                  {t.footer.disclaimer}
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-200 px-4 py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {t.footer.copyright}
        </div>
      </footer>

      {isAuthenticated && <BottomNav />}
    </div>
  );
}
