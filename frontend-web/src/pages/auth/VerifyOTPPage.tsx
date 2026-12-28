import { useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { SignedInCard } from "../../components/common/SignedInCard";
import { useAuth } from "../../contexts/AuthContext";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import { authService } from "../../services/auth.service";

export function VerifyOTPPage() {
  const { isAuthenticated, verifyOtp } = useAuth();
  const { t } = usePreferences();

  const [phoneNumber, setPhoneNumber] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return (
      <section className="mx-auto max-w-lg px-4 py-14 sm:px-6">
        <SignedInCard />
      </section>
    );
  }

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    const cleaned = phoneNumber.trim();
    if (!/^\+?[1-9][0-9]{7,14}$/.test(cleaned)) {
      setError(t.auth.invalidPhone);
      return;
    }
    setSubmitting(true);
    try {
      await authService.requestOtp(cleaned);
      setStep("code");
      setInfo(t.auth.otpSentMessage);
    } catch (err) {
      setError(
        err instanceof ApiRequestError ? err.message : t.auth.backendRequired
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^[0-9]{6}$/.test(code.trim())) {
      setError(t.auth.invalidOtp);
      return;
    }
    setSubmitting(true);
    try {
      await verifyOtp(phoneNumber.trim(), code.trim());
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
          {t.auth.otpTitle}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
          {t.auth.otpSubtitle}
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

        {info && (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-teal-300 bg-teal-50 px-3.5 py-3 text-sm text-teal-900 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-200"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{info}</span>
          </div>
        )}

        {step === "phone" ? (
          <form onSubmit={(e) => void handleSendOtp(e)} className="mt-6 space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="otp-phone"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                {t.auth.phoneLabel}
              </label>
              <input
                id="otp-phone"
                type="tel"
                autoComplete="tel"
                required
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder={t.auth.phonePlaceholder}
                className="tap-target w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="tap-target w-full rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
            >
              {submitting ? t.auth.working : t.auth.sendOtpButton}
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void handleVerify(e)} className="mt-6 space-y-4" noValidate>
            <div className="space-y-1.5">
              <label
                htmlFor="otp-code"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                {t.auth.codeLabel}
              </label>
              <input
                id="otp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="tap-target w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-center font-mono text-lg tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="tap-target w-full rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
            >
              {submitting ? t.auth.working : t.auth.verifyOtpButton}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep("phone");
                setCode("");
                setInfo(null);
              }}
              className="tap-target w-full rounded-xl text-xs font-medium text-slate-600 hover:underline dark:text-slate-400"
            >
              {t.auth.changePhone}
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
          <Link
            to="/login"
            className="tap-target inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            {t.auth.useEmail}
          </Link>
        </div>
      </div>
    </section>
  );
}
