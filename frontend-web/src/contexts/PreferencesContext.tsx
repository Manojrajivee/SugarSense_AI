import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import en from "../i18n/en.json";
import ta from "../i18n/ta.json";
import type { SupportedLanguage, ThemeMode } from "../types/api";

const STORAGE_KEY = "sugarsense.preferences.v1";

interface StoredPreferences {
  language: SupportedLanguage;
  easyMode: boolean;
  theme: ThemeMode;
}

const dictionaries = { en, ta };

function readInitialPreferences(): StoredPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredPreferences>;
      return {
        language: parsed.language === "ta" ? "ta" : "en",
        easyMode: Boolean(parsed.easyMode),
        theme: parsed.theme === "dark" ? "dark" : "light",
      };
    }
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
  return { language: "en", easyMode: false, theme: "light" };
}

interface PreferencesContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  toggleLanguage: () => void;
  easyMode: boolean;
  toggleEasyMode: () => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  t: typeof en;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<StoredPreferences>(readInitialPreferences);

  useEffect(() => {
    document.documentElement.lang = prefs.language;
    document.documentElement.classList.toggle("easy-mode", prefs.easyMode);
    document.documentElement.classList.toggle("dark", prefs.theme === "dark");
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Non-fatal if storage is unavailable.
    }
  }, [prefs]);

  const setLanguage = (language: SupportedLanguage) =>
    setPrefs((prev) => ({ ...prev, language }));
  const toggleLanguage = () =>
    setPrefs((prev) => ({
      ...prev,
      language: prev.language === "en" ? "ta" : "en",
    }));
  const toggleEasyMode = () =>
    setPrefs((prev) => ({ ...prev, easyMode: !prev.easyMode }));
  const toggleTheme = () =>
    setPrefs((prev) => ({
      ...prev,
      theme: prev.theme === "dark" ? "light" : "dark",
    }));

  return (
    <PreferencesContext.Provider
      value={{
        language: prefs.language,
        setLanguage,
        toggleLanguage,
        easyMode: prefs.easyMode,
        toggleEasyMode,
        theme: prefs.theme,
        toggleTheme,
        t: dictionaries[prefs.language],
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }
  return ctx;
}
