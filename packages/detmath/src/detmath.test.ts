import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { exp, log, invNorm, bits, uniform, u32At, Fingerprint, exponential, lognormal, lognormalParams, Stream } from "./index.ts";

const ulp = (x: number) => { const a = Math.abs(x); return a === 0 ? Number.MIN_VALUE : a * 2 ** -52; };

describe("exp and log", () => {
  it("stay within 1 ulp of the native functions", () => {
    let worstExp = 0, worstLog = 0;
    for (let i = 0; i < 200_000; i++) {
      const u = uniform(1, 9, 0, i);
      const x = (u - 0.5) * 1400;
      const n = Math.exp(x);
      if (Number.isFinite(n) && n > 1e-300) worstExp = Math.max(worstExp, Math.abs(exp(x) - n) / ulp(n));
      if (n > 0 && Number.isFinite(n)) worstLog = Math.max(worstLog, Math.abs(log(n) - Math.log(n)) / ulp(Math.log(n) || 1));
    }
    expect(worstExp).toBeLessThanOrEqual(1);
    expect(worstLog).toBeLessThanOrEqual(1);
  });

  it("handle special values", () => {
    expect(exp(0)).toBe(1);
    expect(exp(Infinity)).toBe(Infinity);
    expect(exp(-Infinity)).toBe(0);
    expect(exp(NaN)).toBeNaN();
    expect(exp(710)).toBe(Infinity);
    expect(exp(-746)).toBe(0);
    expect(log(1)).toBe(0);
    expect(log(0)).toBe(-Infinity);
    expect(log(-1)).toBeNaN();
    expect(log(Infinity)).toBe(Infinity);
    expect(Math.abs(log(5e-324) - Math.log(5e-324))).toBeLessThan(1e-12);
  });

  it("are exact inverses to within rounding", () => {
    for (const x of [1e-9, 0.1, 1, 2.5, 100, 1e9]) expect(Math.abs(exp(log(x)) - x) / x).toBeLessThan(1e-15 * 4);
  });
});

describe("golden fingerprint", () => {
  // The value was produced by the E-4 prototype and matched on Node, Chromium, Firefox and WebKit
  // across macOS arm64, Linux x86-64 and Linux arm64. If this changes, replays break: bump the engine version.
  it("matches the cross-engine value from E-4", () => {
    const fp = new Fingerprint();
    for (let i = 0; i < 300_000; i++) {
      const u = uniform(2026, 9, 1, i);
      let b = bits(exp((u - 0.5) * 1500)); fp.addU32(b[0]); fp.addU32(b[1]);
      const y = uniform(2026, 9, 2, i) * exp((uniform(2026, 9, 3, i) - 0.5) * 1400);
      b = bits(log(y)); fp.addU32(b[0]); fp.addU32(b[1]);
      b = bits(invNorm(u)); fp.addU32(b[0]); fp.addU32(b[1]);
    }
    expect(fp.hex()).toBe("e5f1ffcbcadc935a");
  });
});

describe("invNorm", () => {
  it("matches known quantiles", () => {
    expect(invNorm(0.5)).toBeCloseTo(0, 12);
    expect(invNorm(0.975)).toBeCloseTo(1.959963985, 6);
    expect(invNorm(0.001)).toBeCloseTo(-3.090232306, 6);
  });
});

describe("random", () => {
  it("is uniform on (0, 1)", () => {
    const n = 200_000, bins = new Array<number>(10).fill(0);
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const u = uniform(42, Stream.Service, 7, i);
      expect(u > 0 && u < 1).toBe(true);
      sum += u; bins[Math.floor(u * 10)]!++;
    }
    expect(Math.abs(sum / n - 0.5)).toBeLessThan(0.005);
    for (const b of bins) expect(Math.abs(b / n - 0.1)).toBeLessThan(0.005);
  });

  it("gives independent draws per stream, entity and counter", () => {
    const base = u32At(1, Stream.Service, 3, 10);
    expect(u32At(1, Stream.Service, 3, 10)).toBe(base);
    expect(u32At(2, Stream.Service, 3, 10)).not.toBe(base);
    expect(u32At(1, Stream.Arrival, 3, 10)).not.toBe(base);
    expect(u32At(1, Stream.Service, 4, 10)).not.toBe(base);
    expect(u32At(1, Stream.Service, 3, 11)).not.toBe(base);
  });

  it("shows no correlation between adjacent counters", () => {
    const n = 100_000;
    let sxy = 0;
    for (let i = 0; i < n; i++) sxy += (uniform(5, 1, 0, i) - 0.5) * (uniform(5, 1, 0, i + 1) - 0.5);
    expect(Math.abs(sxy / n * 12)).toBeLessThan(0.01);
  });
});

describe("distributions", () => {
  it("have the requested mean", () => {
    const n = 200_000, { mu, sigma } = lognormalParams(10, 0.7);
    let se = 0, sl = 0;
    for (let i = 0; i < n; i++) { se += exponential(uniform(3, 2, 0, i), 10); sl += lognormal(uniform(3, 2, 1, i), mu, sigma); }
    expect(Math.abs(se / n - 10)).toBeLessThan(0.1);
    expect(Math.abs(sl / n - 10)).toBeLessThan(0.1);
  });
});

describe("ADR-002 guard", () => {
  it("no implementation-defined math in the deterministic core", () => {
    const dir = dirname(fileURLToPath(import.meta.url));
    const banned = /Math\.(exp|expm1|log|log2|log10|log1p|pow|sin|cos|tan|asin|acos|atan|atan2|sinh|cosh|tanh|cbrt|hypot|random)\b|\*\*/;
    for (const f of readdirSync(dir).filter((x) => x.endsWith(".ts") && !x.endsWith(".test.ts"))) {
      const code = readFileSync(join(dir, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      expect(banned.test(code), `${f} uses implementation-defined math`).toBe(false);
    }
  });
});
