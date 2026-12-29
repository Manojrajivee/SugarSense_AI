import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { setAccessToken } from "../services/api";
import { authService } from "../services/auth.service";
import type { AuthPayload, UserSummary } from "../types/api";

// Deduplicate the boot refresh so React StrictMode double-mounts never trigger
// two competing rotating-token requests against the same HttpOnly cookie.
let pendingBootRefresh: Promise<AuthPayload | null> | null = null;

function runBootRefresh(): Promise<AuthPayload | null> {
  if (!pendingBootRefresh) {
    pendingBootRefresh = authService
      .refresh()
      .then((res) => res.data ?? null)
      .catch(() => null)
      .finally(() => {
        // Keep resolved promise short-lived only for the StrictMode double-mount window.
        setTimeout(() => {
          pendingBootRefresh = null;
        }, 500);
      });
  }
  return pendingBootRefresh;
}

interface AuthContextValue {
  user: UserSummary | null;
  initializing: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  verifyOtp: (phoneNumber: string, code: string) => Promise<void>;
  startGuestSession: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [initializing, setInitializing] = useState(true);

  const applySession = useCallback((payload: AuthPayload) => {
    setAccessToken(payload.accessToken);
    setUser(payload.user);
  }, []);

  // Silent session restore using HttpOnly refresh cookie (Critical Test #1).
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const payload = await runBootRefresh();
        if (active && payload) {
          applySession(payload);
        } else if (active) {
          setAccessToken(null);
          setUser(null);
        }
      } finally {
        if (active) {
          setInitializing(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [applySession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authService.login(email, password);
      if (res.data) applySession(res.data);
    },
    [applySession]
  );

  const register = useCallback(
    async (email: string, password: string) => {
      const res = await authService.register(email, password);
      if (res.data) applySession(res.data);
    },
    [applySession]
  );

  const verifyOtp = useCallback(
    async (phoneNumber: string, code: string) => {
      const res = await authService.verifyOtp(phoneNumber, code);
      if (res.data) applySession(res.data);
    },
    [applySession]
  );

  const startGuestSession = useCallback(async () => {
    const res = await authService.startGuest();
    if (res.data) applySession(res.data);
  }, [applySession]);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        initializing,
        isAuthenticated: user !== null,
        login,
        register,
        verifyOtp,
        startGuestSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
