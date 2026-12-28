import { usePreferences } from "../../contexts/PreferencesContext";

interface LegalSection {
  heading: string;
  body: string;
}

interface LegalDocumentViewProps {
  title: string;
  subtitle: string;
  sections: LegalSection[];
}

export function LegalDocumentView({
  title,
  subtitle,
  sections,
}: LegalDocumentViewProps) {
  const { t } = usePreferences();

  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <header className="space-y-3 border-b border-slate-200 pb-8 dark:border-slate-800">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-400">
          {t.legal.lastUpdated}
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          {title}
        </h1>
        <p className="text-base text-slate-600 dark:text-slate-300">
          {subtitle}
        </p>
      </header>

      <div className="mt-8 space-y-6">
        {sections.map((section) => (
          <section
            key={section.heading}
            className="easy-border rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {section.heading}
            </h2>
            <p className="mt-2 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {section.body}
            </p>
          </section>
        ))}
      </div>
    </article>
  );
}
