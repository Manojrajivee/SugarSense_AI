import { useCallback, useEffect, useState } from "react";
import { fetchSystemHealth } from "../services/api";
import type { SystemHealth } from "../types/api";

type HealthState =
  | { status: "checking"; data: null }
  | { status: "online"; data: SystemHealth }
  | { status: "offline"; data: null };

export function useBackendHealth() {
  const [state, setState] = useState<HealthState>({
    status: "checking",
    data: null,
  });

  const check = useCallback(async () => {
    setState({ status: "checking", data: null });
    try {
      const res = await fetchSystemHealth();
      if (res.success && res.data) {
        setState({ status: "online", data: res.data });
      } else {
        setState({ status: "offline", data: null });
      }
    } catch {
      setState({ status: "offline", data: null });
    }
  }, []);

  useEffect(() => {
    void check();
  }, [check]);

  return { ...state, retry: check };
}
