import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getSupabaseAuth } from "./index";
import { resetAccountScopedRuntime } from "./account-runtime";
import type { AuthSessionState } from "./supabase-types";

const INITIAL_STATE: AuthSessionState = { status: "loading", session: null, error: null };
const AuthSessionContext = createContext<AuthSessionState>(INITIAL_STATE);

export function AuthSessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthSessionState>(INITIAL_STATE);
  const previousUserId = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    const apply = (next: AuthSessionState) => {
      if (!active) return;
      const nextUserId = next.session?.identity.id ?? null;
      if (nextUserId !== previousUserId.current && (previousUserId.current !== null || nextUserId !== null)) {
        previousUserId.current = nextUserId;
        resetAccountScopedRuntime();
        void queryClient.cancelQueries();
        queryClient.clear();
      }
      setState(next);
    };

    try {
      const service = getSupabaseAuth();
      unsubscribe = service.subscribe(apply);
      void service.getSession().then((result) => {
        if (!result.ok) apply({ status: "signed-out", session: null, error: result.error });
      }).catch((reason: unknown) => {
        apply({
          status: "signed-out",
          session: null,
          error: { message: reason instanceof Error ? reason.message : "Authentication could not be initialized." },
        });
      });
    } catch (reason: unknown) {
      apply({
        status: "signed-out",
        session: null,
        error: { message: reason instanceof Error ? reason.message : "Authentication could not be initialized." },
      });
    }
    return () => {
      active = false;
      unsubscribe();
    };
  }, [queryClient]);

  const value = useMemo(() => state, [state]);
  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
}

export function useAuthSession(): AuthSessionState {
  return useContext(AuthSessionContext);
}
