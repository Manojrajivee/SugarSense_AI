import { AlertTriangle, BookOpen } from "lucide-react";
import { SectionHeader } from "../../components/common/SectionHeader";
import { usePreferences } from "../../contexts/PreferencesContext";

export function GuidelinesPage() {
  const { t } = usePreferences();

  return (
    <div className="mx-auto max-w-5xl space-y-14 px-4 py-14 sm:px-6">
      <SectionHeader
        eyebrow={t.guidelinesPage.eyebrow}
        title={t.guidelinesPage.title}
        subtitle={t.guidelinesPage.subtitle}
      />

      <div className="grid gap-6 md:grid-cols-3">
        {t.guidelinesPage.cards.map((card) => (
          <article
            key={`${card.code}-${card.badge}`}
            className="easy-border flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400">
                  {card.body}
                </span>
                <BookOpen
                  className="h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
              </div>
              <p className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
                {card.threshold}
              </p>
              <span className="mt-2 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {card.badge}
              </span>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {card.desc}
              </p>
            </div>
            <p className="mt-5 font-mono text-xs text-slate-400">
              {card.code}
            </p>
          </article>
        ))}
      </div>

      <section className="easy-border rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {t.guidelinesPage.howTitle}
        </h2>
        <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          {t.guidelinesPage.howBody}
        </p>
      </section>

      <aside className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p className="text-sm font-medium leading-relaxed">
          {t.guidelinesPage.disclaimerNote}
        </p>
      </aside>
    </div>
  );
}
