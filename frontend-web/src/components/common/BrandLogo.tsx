import { Droplets } from "lucide-react";
import { Link } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";

export function BrandLogo() {
  const { t } = usePreferences();

  return (
    <Link
      to="/"
      className="tap-target inline-flex items-center gap-2.5 rounded-lg text-slate-900 no-underline dark:text-white"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
        <Droplets className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="text-lg font-bold tracking-tight">{t.brand}</span>
    </Link>
  );
}
