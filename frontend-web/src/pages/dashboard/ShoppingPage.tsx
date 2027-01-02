import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { apiGet, apiPost, apiRequest, ApiRequestError } from "../../services/api";

interface ShoppingItem {
  id: string;
  itemName: string;
  notes: string | null;
  checked: boolean;
}

export function ShoppingPage() {
  const { t } = usePreferences();
  const [items, setItems] = useState<ShoppingItem[]>([]);
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiGet<ShoppingItem[]>("/shopping-list");
      setItems(res.data ?? []);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
    }
  }, [t.auth.backendRequired]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    try {
      await apiPost("/shopping-list", {
        itemName: name.trim(),
        notes: notes.trim() || null,
      });
      setName("");
      setNotes("");
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
    }
  }

  async function toggle(item: ShoppingItem) {
    try {
      await apiRequest(`/shopping-list/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ checked: !item.checked }),
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
    }
  }

  async function remove(id: string) {
    try {
      await apiRequest(`/shopping-list/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-2">
        <Link to="/discover" className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.bottomNav.discover}
        </Link>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          <ShoppingBag className="h-6 w-6 text-teal-600" aria-hidden="true" />
          Smart Shopping List
        </h1>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleAdd(e)} className="grid gap-3 rounded-3xl border border-slate-200 bg-white p-5 sm:grid-cols-[1fr_1fr_auto] dark:border-slate-800 dark:bg-slate-900">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Item name (e.g. Unsweetened oats)"
          className="tap-target rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
        <input
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Notes (check added sugar)"
          className="tap-target rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
        <button type="submit" disabled={!name.trim()} className="tap-target inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add
        </button>
      </form>

      <div className="space-y-2">
        {items.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            Your shopping list is empty.
          </p>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="easy-border flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <label className="flex flex-1 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={() => void toggle(item)}
                  className="h-4 w-4 accent-teal-600"
                />
                <span className={item.checked ? "line-through text-slate-400" : "font-semibold text-slate-900 dark:text-white"}>
                  {item.itemName}
                  {item.notes ? <span className="ml-2 font-normal text-xs text-slate-500">({item.notes})</span> : null}
                </span>
              </label>
              <button type="button" onClick={() => void remove(item.id)} aria-label={`Delete ${item.itemName}`} className="tap-target rounded-lg p-2 text-rose-600 hover:bg-rose-50 dark:text-rose-400">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
