import { useState, type FormEvent } from "react";
import {
  ArrowLeftRight,
  Leaf,
  Search,
  ShoppingBag,
  TriangleAlert,
} from "lucide-react";
import { Link } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { foodService } from "../../services/food.service";
import type { FoodProductView } from "../../types/api";

export function DiscoverPage() {
  const { t } = usePreferences();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FoodProductView[] | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSearch(e: FormEvent) {
    e.preventDefault();
    if (query.trim().length < 2) return;
    setBusy(true);
    try {
      const res = await foodService.search(query);
      setResults(res.data ?? []);
    } finally {
      setBusy(false);
    }
  }

  const cards = [
    { icon: ArrowLeftRight, to: "/discover/compare", ...t.appShell.discoverCards.compare },
    { icon: Leaf, to: "/scanner", ...t.appShell.discoverCards.alternatives },
    { icon: TriangleAlert, to: "/discover/ingredients", ...t.appShell.discoverCards.hiddenSugar },
    { icon: ShoppingBag, to: "/discover/shopping", ...t.appShell.discoverCards.shopping },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          {t.appShell.discoverTitle}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          {t.appShell.discoverSubtitle}
        </p>
      </header>

      <form
        onSubmit={(e) => void handleSearch(e)}
        className="flex flex-wrap gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.appShell.discoverSearchPlaceholder}
            className="tap-target w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          className="tap-target rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
        >
          {t.scanner.searchButton}
        </button>
      </form>

      {results && (
        <section className="space-y-2">
          {results.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t.scanner.noResults}
            </p>
          ) : (
            results.map((item) => (
              <Link
                key={item.id}
                to={`/foods/${item.id}`}
                className="tap-target flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-400 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">{item.productName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.brand ?? item.dataSource}</p>
                </div>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
                  {item.verificationStatus}
                </span>
              </Link>
            ))
          )}
        </section>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.title}
              to={c.to}
              className="easy-border rounded-3xl border border-slate-200 bg-white p-6 transition hover:border-teal-400 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{c.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{c.desc}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
