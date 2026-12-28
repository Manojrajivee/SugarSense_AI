import {
  Camera,
  Dumbbell,
  FileCheck2,
  Gauge,
  Smartphone,
  Users,
} from "lucide-react";
import { SectionHeader } from "../../components/common/SectionHeader";
import { usePreferences } from "../../contexts/PreferencesContext";

const sectionIcons = [
  Camera,
  Gauge,
  FileCheck2,
  Dumbbell,
  Users,
  Smartphone,
];

export function FeaturesPage() {
  const { t } = usePreferences();

  return (
    <div className="mx-auto max-w-6xl space-y-16 px-4 py-14 sm:px-6">
      <SectionHeader
        eyebrow={t.featuresPage.eyebrow}
        title={t.featuresPage.title}
        subtitle={t.featuresPage.subtitle}
      />

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {t.featuresPage.sections.map((section, idx) => {
          const Icon = sectionIcons[idx % sectionIcons.length];
          return (
            <article
              key={section.title}
              className="easy-border rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                {section.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {section.desc}
              </p>
            </article>
          );
        })}
      </div>

      <section className="easy-border rounded-3xl border border-teal-200 bg-teal-50/60 p-8 dark:border-teal-900/60 dark:bg-teal-950/25">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {t.featuresPage.priorityTitle}
        </h2>
        <ol className="mt-5 space-y-3 text-base text-slate-800 dark:text-slate-200">
          {t.featuresPage.priorities.map((line) => (
            <li
              key={line}
              className="rounded-xl border border-teal-200/80 bg-white px-4 py-3 font-medium dark:border-slate-800 dark:bg-slate-900"
            >
              {line}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
