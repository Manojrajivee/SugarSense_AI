import { useState, type FormEvent } from "react";
import { AlertCircle, Smartphone, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { SignedInCard } from "../../components/common/SignedInCard";
import { useAuth } from "../../contexts/AuthContext";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";

export function LoginPage() {
  const { isAuthenticated, login, startGuestSession } = useAuth();
  const { t } = usePreferences();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [googleInfo, setGoogleInfo] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return (
      <section className="mx-auto max-w-lg px-4 py-14 sm:px-6">
        <SignedInCard />
      </section>
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.includes("@")) {
      setError(t.auth.invalidEmail);
      return;
    }
    if (!password) {
      setError(t.auth.shortPassword);
      return;
    }
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.message);
      } else {
        setError(t.auth.backendRequired);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGuest() {
    setError(null);
    setSubmitting(true);
    try {
      await startGuestSession();
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="easy-border rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {t.auth.loginTitle}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          {t.auth.loginSubtitle}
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

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              {t.auth.emailLabel}
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.auth.emailPlaceholder}
              className="tap-target w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              {t.auth.passwordLabel}
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="tap-target w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="tap-target w-full rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
          >
            {submitting ? t.auth.working : t.auth.loginButton}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          <span>{t.auth.orUse}</span>
          <span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
        </div>

        <div className="space-y-2.5">
          <Link
            to="/verify-otp"
            className="tap-target inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Smartphone className="h-4 w-4" aria-hidden="true" />
            {t.auth.usePhoneOtp}
          </Link>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleGuest()}
            className="tap-target inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <UserRound className="h-4 w-4" aria-hidden="true" />
            {t.auth.continueGuest}
          </button>

          <button
            type="button"
            onClick={() => setGoogleInfo((prev) => !prev)}
            className="tap-target w-full rounded-xl border border-dashed border-slate-300 px-4 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            {t.auth.googlePending}
          </button>
          {googleInfo && (
            <p className="rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {t.auth.googleNote}
            </p>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
          {t.auth.noAccount}{" "}
          <Link
            to="/register"
            className="font-semibold text-teal-700 hover:underline dark:text-teal-400"
          >
            {t.auth.createOne}
          </Link>
        </p>
      </div>
    </section>
  );
}
