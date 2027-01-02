import {
  Camera,
  ClipboardList,
  Compass,
  Home,
  UserCircle2,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { usePreferences } from "../../contexts/PreferencesContext";

export function BottomNav() {
  const { t } = usePreferences();

  const items = [
    { to: "/dashboard", label: t.bottomNav.home, icon: Home },
    { to: "/scanner", label: t.bottomNav.scan, icon: Camera },
    { to: "/track", label: t.bottomNav.track, icon: ClipboardList },
    { to: "/discover", label: t.bottomNav.discover, icon: Compass },
    { to: "/profile", label: t.bottomNav.profile, icon: UserCircle2 },
  ];

  return (
    <nav
      aria-label="Mobile primary navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-950/95"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `tap-target flex min-h-[52px] flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold transition ${
                  isActive
                    ? "text-teal-700 dark:text-teal-400"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`
              }
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
