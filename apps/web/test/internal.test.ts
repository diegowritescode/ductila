import { describe, expect, it } from "vitest";
import { internalTools } from "../lib/server/env.ts";

describe("internal tools", () => {
  it("open in development and stay closed on a production server unless asked for", () => {
    expect(internalTools({ NODE_ENV: "development" })).toBe(true);
    expect(internalTools({ NODE_ENV: "production" })).toBe(false);
    expect(internalTools({ NODE_ENV: "production", DUCTILA_INTERNAL_TOOLS: "0" })).toBe(false);
    expect(internalTools({ NODE_ENV: "production", DUCTILA_INTERNAL_TOOLS: "1" })).toBe(true);
  });
});
