import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, Shield, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";
import { ApiRequestError } from "../../services/api";
import {
  advancedService,
  type FamilyGroupView,
} from "../../services/advanced.service";

export function FamilyPage() {
  const { t } = usePreferences();
  const [groups, setGroups] = useState<FamilyGroupView[]>([]);
  const [groupName, setGroupName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await advancedService.listFamilyGroups();
      setGroups(res.data ?? []);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
    }
  }, [t.auth.backendRequired]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!groupName.trim()) return;
    setError(null);
    setBusy(true);
    try {
      await advancedService.createFamilyGroup(groupName.trim());
      setGroupName("");
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t.auth.backendRequired);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <div className="space-y-2">
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-700 hover:underline dark:text-teal-400">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {t.scanner.backDashboard}
        </Link>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900 sm:text-3xl dark:text-white">
          <Users className="h-6 w-6 text-teal-600" aria-hidden="true" />
          Family Groups
        </h1>
        <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Shield className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
          Role-scoped privacy enforced on the backend — unauthorized profiles are blocked.
        </p>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={(e) => void handleCreate(e)} className="flex flex-wrap gap-3 rounded-3xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <input
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
          placeholder="Household name (e.g. Home Family)"
          className="tap-target flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
        <button type="submit" disabled={busy || !groupName.trim()} className="tap-target rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60">
          Create Group
        </button>
      </form>

      <div className="space-y-4">
        {groups.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            No family groups created yet.
          </p>
        ) : (
          groups.map((g) => (
            <article key={g.id} className="easy-border rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">{g.groupName}</h2>
              <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800">
                {g.members.map((m) => (
                  <li key={m.id} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {m.fullName} ({m.relationshipRole})
                    </span>
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:bg-teal-950/70 dark:text-teal-300">
                      {m.permissionLevel}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
