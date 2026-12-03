"use client";
import { createContext, useContext } from "react";

/** `telemetry`: this deployment can store analytics events, so visitors are asked for consent. */
export interface BackendInfo { enabled: boolean; github: boolean; email: boolean; telemetry: boolean }
const Ctx = createContext<BackendInfo>({ enabled: false, github: false, email: false, telemetry: false });

/** Tells client components whether accounts are configured on this deployment. */
export function BackendProvider({ value, children }: { value: BackendInfo; children: React.ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useBackend = () => useContext(Ctx);
