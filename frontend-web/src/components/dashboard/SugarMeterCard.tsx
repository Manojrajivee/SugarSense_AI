import { CircleHelp } from "lucide-react";

interface SugarMeterCardProps {
  title: string;
  description: string;
  consumedGrams: number | null;
  limitGrams: number | null;
  unknownLabel: string;
  statusNote: string;
  tone: "teal" | "amber";
}

export function SugarMeterCard({
  title,
  description,
  consumedGrams,
  limitGrams,
  unknownLabel,
  statusNote,
  tone,
}: SugarMeterCardProps) {
  const isUnknown = consumedGrams === null;
  const percent =
    consumedGrams !== null && limitGrams !== null && limitGrams > 0
      ? Math.min(100, Math.round((consumedGrams / limitGrams) * 100))
      : 0;

  const barColor =
    tone === "amber" ? "bg-amber-500" : "bg-teal-600 dark:bg-teal-500";
  const accentText =
    tone === "amber"
      ? "text-amber-700 dark:text-amber-300"
      : "text-teal-700 dark:text-teal-300";

  return (
    <article className="easy-border rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            {title}
          </h3>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            {description}
          </p>
        </div>

        <span className={`inline-flex items-center gap-1.5 text-2xl font-extrabold ${accentText}`}>
          {isUnknown ? (
            <>
              <CircleHelp className="h-5 w-5" aria-hidden="true" />
              <span className="text-lg">{unknownLabel}</span>
            </>
          ) : (
            <span>{consumedGrams.toFixed(1)} g</span>
          )}
        </span>
      </div>

      <div
        className="mt-4 h-3.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={title}
      >
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${percent}%` }}
        />
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        {statusNote}
      </p>
    </article>
  );
}
