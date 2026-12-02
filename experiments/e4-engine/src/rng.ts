/*
 * Counter-based random numbers (ADR-004 prototype).
 *
 * Every draw is a pure function of (seed, stream, entity, counter). There is
 * no shared sequential state, so changing one node's parameters cannot shift
 * the draws that any other purpose or entity receives. That is what makes
 * common-random-number comparisons (A vs B on the same seed) possible.
 *
 * Integer operations only (Math.imul, shifts, xor).
 */

export const STREAM_ARRIVAL = 1;
export const STREAM_SERVICE = 2;
export const STREAM_RETRY = 3;
export const STREAM_SWEEP = 9;

function fmix32(h: number): number {
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** One 32-bit draw for the given key. */
export function u32At(seed: number, stream: number, entity: number, counter: number, lane: number): number {
  let h = fmix32((seed | 0) ^ Math.imul(stream + 1, 0x9e3779b1));
  h = fmix32(h ^ Math.imul(entity + 1, 0x85ebca77));
  h = fmix32(h ^ Math.imul(counter + 1, 0xc2b2ae3d));
  h = fmix32(h ^ Math.imul(lane + 1, 0x27d4eb2f));
  return h;
}

/** Uniform double in the open interval (0, 1), 53 bits. */
export function uniform(seed: number, stream: number, entity: number, counter: number): number {
  const a = u32At(seed, stream, entity, counter, 0) >>> 5; // 27 bits
  const b = u32At(seed, stream, entity, counter, 1) >>> 6; // 26 bits
  return (a * 67108864 + b + 0.5) / 9007199254740992;
}
