import { useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { api, setToken } from "@/data";
import type { Session, User } from "@/domain/types";

const KEY = "0desparche:sesion";

interface SessionValue {
  user: User | null;
  signIn: (session: Session) => void;
  signOut: () => void;
  refresh: () => Promise<void>;
  askAuth: (reason: string, then?: () => void) => void;
  authRequest: { reason: string; then?: () => void } | null;
  closeAuth: () => void;
}

const Ctx = createContext<SessionValue | null>(null);

function restore(): Session | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function persist(session: Session | null) {
  try {
    if (session) localStorage.setItem(KEY, JSON.stringify(session));
    else localStorage.removeItem(KEY);
  } catch {
    return;
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const [session, setSession] = useState<Session | null>(() => {
    const saved = restore();
    setToken(saved?.token ?? null);
    return saved;
  });
  const [authRequest, setAuthRequest] = useState<SessionValue["authRequest"]>(null);

  const signIn = useCallback(
    (next: Session) => {
      setToken(next.token);
      persist(next);
      setSession(next);
      client.invalidateQueries();
    },
    [client],
  );

  const signOut = useCallback(() => {
    setToken(null);
    persist(null);
    setSession(null);
    client.clear();
  }, [client]);

  const refresh = useCallback(async () => {
    if (!session) return;
    try {
      const user = await api.me();
      const next = { token: session.token, user };
      persist(next);
      setSession(next);
    } catch {
      signOut();
    }
  }, [session, signOut]);

  const refreshed = useRef(false);
  useEffect(() => {
    if (refreshed.current) return;
    refreshed.current = true;
    refresh();
  }, [refresh]);

  const value = useMemo<SessionValue>(
    () => ({
      user: session?.user ?? null,
      signIn,
      signOut,
      refresh,
      askAuth: (reason, then) => setAuthRequest({ reason, then }),
      authRequest,
      closeAuth: () => setAuthRequest(null),
    }),
    [session, signIn, signOut, refresh, authRequest],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(Ctx);
  if (!value) throw new Error("SessionProvider");
  return value;
}
