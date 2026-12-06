"use client";
import { useEffect } from "react";
import { markCaseRead } from "@/lib/cases";

/** A case read on the page a signed-out visitor sees is not shown again when the exercise opens after signing in. */
export default function CaseSeen({ id }: { id: string }) {
  useEffect(() => { markCaseRead(id); }, [id]);
  return null;
}
