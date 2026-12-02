"use client";
import { createContext, useContext } from "react";

export interface BackendInfo { enabled: boolean; github: boolean }
const Ctx = createContext<BackendInfo>({ enabled: false, github: false });

/** Tells client components whether accounts are configured on this deployment. */
export function BackendProvider({ value, children }: { value: BackendInfo; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useBackend = () => useContext(Ctx);
