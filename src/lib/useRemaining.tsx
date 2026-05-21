"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";

interface RemainingState {
  remaining: number;
  max: number;
  exhausted: boolean;
  loading: boolean;
}

const DEFAULT_MAX = 100;

const Ctx = createContext<RemainingState>({
  remaining: DEFAULT_MAX,
  max: DEFAULT_MAX,
  exhausted: false,
  loading: true,
});

export function useRemaining(): RemainingState {
  return useContext(Ctx);
}

export function RemainingProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<RemainingState>({
    remaining: DEFAULT_MAX,
    max: DEFAULT_MAX,
    exhausted: false,
    loading: true,
  });
  const mountedRef = useRef(true);

  const fetch_ = useCallback(async () => {
    try {
      const res = await fetch("/api/remaining", { cache: "no-store" });
      if (!res.ok || !mountedRef.current) return;
      const data = (await res.json()) as { remaining: number; max: number; exhausted: boolean };
      if (mountedRef.current) {
        setState({ remaining: data.remaining, max: data.max, exhausted: data.exhausted, loading: false });
      }
    } catch {
      if (mountedRef.current) setState((s) => ({ ...s, loading: false }));
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetch_();

    const onVisible = () => { if (!document.hidden) fetch_(); };
    document.addEventListener("visibilitychange", onVisible);
    const id = setInterval(() => { if (!document.hidden) fetch_(); }, 30_000);

    return () => {
      mountedRef.current = false;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [fetch_]);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}
