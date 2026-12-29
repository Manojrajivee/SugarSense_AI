import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { usePreferences } from "../../contexts/PreferencesContext";

export function BrandLogo() {
  const { t } = usePreferences();
  const { isAuthenticated } = useAuth();

  return (
    <Link
      to={isAuthenticated ? "/dashboard" : "/"}
      className="tap-target inline-flex items-center gap-2.5 rounded-lg text-slate-900 no-underline dark:text-white"
    >
      <img
        src="/app-icon.png?v=2"
        alt=""
        width={36}
        height={36}
        className="h-9 w-9 rounded-xl object-cover shadow-sm"
      />
      <span className="text-lg font-bold tracking-tight">{t.brand}</span>
    </Link>
  );
}
