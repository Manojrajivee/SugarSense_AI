import {
  Accessibility,
  ArrowRight,
  Brain,
  CheckCircle2,
  Dumbbell,
  Gauge,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { SectionHeader } from "../../components/common/SectionHeader";
import { SugarMeterPreview } from "../../components/common/SugarMeterPreview";
import { usePreferences } from "../../contexts/PreferencesContext";

const highlightIcons = [
  Gauge,
  ShieldCheck,
  Accessibility,
  Dumbbell,
  Users,
  Brain,
];

export function LandingPage() {
  const { t } = usePreferences();

  return (
    <div className="space-y-20 pb-20 sm:space-y-28">
      {/* Hero */}
      <section className="border-b border-slate-200/70 bg-gradient-to-b from-teal-50/70 via-white to-slate-50 dark:border-slate-800/80 dark:from-teal-950/30 dark:via-slate-950 dark:to-slate-950">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800 dark:border-teal-900 dark:bg-teal-950/70 dark:text-teal-300">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {t.hero.eyebrow}
            </span>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-tight dark:text-white">
              {t.hero.title}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
              {t.hero.subtitle}
            </p>

            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/register"
                className="tap-target inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-base font-semibold text-white shadow-md shadow-teal-600/20 transition hover:bg-teal-700"
              >
                {t.hero.primaryCta}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/guidelines"
                className="tap-target inline-flex items-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                {t.hero.secondaryCta}
              </Link>
            </div>

            <p className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-400"
                aria-hidden="true"
              />
              <span>{t.hero.trustLine}</span>
            </p>
          </div>

          <div>
            <SugarMeterPreview />
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader
          eyebrow={t.howItWorks.eyebrow}
          title={t.howItWorks.title}
        />

        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {t.howItWorks.steps.map((item) => (
            <li
              key={item.step}
              className="easy-border rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-sm font-bold text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
                {item.step}
              </span>
              <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {item.desc}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Highlights */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeader
          eyebrow={t.highlights.eyebrow}
          title={t.highlights.title}
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {t.highlights.items.map((item, idx) => {
            const Icon = highlightIcons[idx % highlightIcons.length];
            return (
              <article
                key={item.title}
                className="easy-border rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-teal-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-teal-700"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {item.desc}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="rounded-3xl bg-gradient-to-r from-teal-700 to-emerald-600 px-6 py-12 text-center text-white shadow-xl sm:px-12">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {t.cta.title}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-teal-50">
            {t.cta.subtitle}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/register"
              className="tap-target inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-base font-semibold text-teal-800 shadow-sm transition hover:bg-teal-50"
            >
              {t.cta.primary}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/faq"
              className="tap-target inline-flex items-center rounded-xl border border-white/40 bg-white/10 px-6 py-3 text-base font-semibold text-white transition hover:bg-white/20"
            >
              {t.cta.secondary}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
