"use client";
import { createContext, useContext } from "react";
import { authClient } from "./auth-client";
import { useBackend } from "./backend";

export interface SessionInfo { email: string | null; pending: boolean }
const Ctx = createContext<SessionInfo>({ email: null, pending: false });

function Live({ initialEmail, children }: { initialEmail: string | null; children: React.ReactNode }) {
  const { data, isPending } = authClient.useSession();
  // Until the browser has asked, the answer the server gave with the page stands: nothing flickers.
  return <Ctx.Provider value={{ email: isPending ? initialEmail : data?.user.email ?? null, pending: false }}>{children}</Ctx.Provider>;
}

/** Provides the signed-in user. When accounts are not configured it never calls the server. */
export function SessionProvider({ initialEmail, children }: { initialEmail: string | null; children: React.ReactNode }) {
  const { enabled } = useBackend();
  return enabled ? <Live initialEmail={initialEmail}>{children}</Live> : <Ctx.Provider value={{ email: null, pending: false }}>{children}</Ctx.Provider>;
}
export const useSession = () => useContext(Ctx);
