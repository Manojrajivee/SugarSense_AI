import { CheckCircle2, LogOut, UserCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { usePreferences } from "../../contexts/PreferencesContext";

export function SignedInCard() {
  const { user, logout } = useAuth();
  const { t } = usePreferences();

  if (!user) return null;

  return (
    <div className="easy-border rounded-3xl border border-teal-200 bg-white p-8 shadow-sm dark:border-teal-900 dark:bg-slate-900">
      <div className="flex items-center gap-3 text-teal-700 dark:text-teal-400">
        <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {t.auth.signedInTitle}
        </h1>
      </div>

      <div className="mt-5 flex items-center gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
        <UserCircle2 className="h-9 w-9 text-teal-600 dark:text-teal-400" aria-hidden="true" />
        <div className="min-w-0">
          <p className="truncate font-semibold text-slate-900 dark:text-white">
            {user.isGuest ? t.auth.guestBadge : (user.email ?? user.phoneNumber)}
          </p>
          <p className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">
            {user.id}
          </p>
        </div>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {user.isGuest ? t.auth.signedInGuest : t.auth.signedInMember}
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          to="/"
          className="tap-target inline-flex items-center justify-center rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
        >
          {t.nav.home}
        </Link>
        <button
          type="button"
          onClick={() => void logout()}
          className="tap-target inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {t.auth.logout}
        </button>
      </div>
    </div>
  );
}
