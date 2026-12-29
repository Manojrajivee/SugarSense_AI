import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  getRefreshToken,
  mobileAuthApi,
  saveRefreshToken,
  setMobileAccessToken,
  type MobileAuthPayload,
  type MobileUser,
} from "../services/api";

interface MobileAuthContextValue {
  user: MobileUser | null;
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  continueGuest: () => Promise<void>;
  logout: () => Promise<void>;
}

const MobileAuthContext = createContext<MobileAuthContextValue | null>(null);

export function MobileAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<MobileUser | null>(null);
  const [initializing, setInitializing] = useState(true);

  const applySession = useCallback(async (payload: MobileAuthPayload) => {
    setMobileAccessToken(payload.accessToken);
    if (payload.refreshToken) {
      await saveRefreshToken(payload.refreshToken);
    }
    setUser(payload.user);
  }, []);

  // Critical Test #1: restore persistent session using SecureStore refresh token.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await getRefreshToken();
        if (stored) {
          const res = await mobileAuthApi.refresh(stored);
          if (active && res.data) {
            await applySession(res.data);
          }
        }
      } catch {
        await saveRefreshToken(null);
        setMobileAccessToken(null);
      } finally {
        if (active) setInitializing(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [applySession]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await mobileAuthApi.login(email, password);
      if (res.data) await applySession(res.data);
    },
    [applySession]
  );

  const continueGuest = useCallback(async () => {
    const res = await mobileAuthApi.guest();
    if (res.data) await applySession(res.data);
  }, [applySession]);

  const logout = useCallback(async () => {
    const stored = await getRefreshToken();
    try {
      await mobileAuthApi.logout(stored);
    } finally {
      await saveRefreshToken(null);
      setMobileAccessToken(null);
      setUser(null);
    }
  }, []);

  return (
    <MobileAuthContext.Provider
      value={{ user, initializing, login, continueGuest, logout }}
    >
      {children}
    </MobileAuthContext.Provider>
  );
}

export function useMobileAuth() {
  const ctx = useContext(MobileAuthContext);
  if (!ctx) throw new Error("useMobileAuth must be inside MobileAuthProvider");
  return ctx;
}
