/* Sampling helpers. Each takes one uniform in (0, 1) and returns one sample, so a draw count is always fixed. */
import { exp, log, invNorm } from "./math.ts";

/** Exponential with the given mean. */
export function exponential(u: number, mean: number): number {
  return -log(u) * mean;
}

/** Parameters of a lognormal with the given mean and coefficient of variation. Compute once per node. */
export function lognormalParams(mean: number, cv: number): { mu: number; sigma: number } {
  const sigma2 = log(1 + cv * cv);
  return { mu: log(mean) - sigma2 / 2, sigma: Math.sqrt(sigma2) };
}

export function lognormal(u: number, mu: number, sigma: number): number {
  return exp(mu + sigma * invNorm(u));
}
