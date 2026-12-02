"use client";
import { createContext, useContext } from "react";
import { authClient } from "./auth-client";
import { useBackend } from "./backend";

export interface SessionInfo { email: string | null; pending: boolean }
const Ctx = createContext<SessionInfo>({ email: null, pending: false });

function Live({ children }: { children: React.ReactNode }) {
  const { data, isPending } = authClient.useSession();
  return <Ctx.Provider value={{ email: data?.user.email ?? null, pending: isPending }}>{children}</Ctx.Provider>;
}

/** Provides the signed-in user. When accounts are not configured it never calls the server. */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const { enabled } = useBackend();
  return enabled ? <Live>{children}</Live> : <Ctx.Provider value={{ email: null, pending: false }}>{children}</Ctx.Provider>;
}
export const useSession = () => useContext(Ctx);
