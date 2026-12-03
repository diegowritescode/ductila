/*
 * Counter-based random numbers (ADR-004).
 *
 * Every draw is a pure function of (seed, stream, entity, counter). There is
 * no sequential state, so changing one node's parameters cannot shift the
 * draws that any other purpose or entity receives. This is what makes
 * common-random-number comparisons (A against B on the same seed) possible.
 *
 * Integer operations only: Math.imul, shifts and xor.
 */

/** Purposes that own an independent stream. Values are part of the replay format: never renumber. */
export const Stream = {
  Arrival: 1,
  Service: 2,
  Retry: 3,
  Fault: 4,
  Cache: 5,
  Routing: 6,
  Variation: 7,
  Read: 8,
  Poison: 9,
  Pause: 10,
} as const;
export type StreamId = (typeof Stream)[keyof typeof Stream];

function fmix32(h: number): number {
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** One unsigned 32-bit draw for the given key. `lane` selects independent words of the same draw. */
export function u32At(seed: number, stream: number, entity: number, counter: number, lane = 0): number {
  let h = fmix32((seed | 0) ^ Math.imul(stream + 1, 0x9e3779b1));
  h = fmix32(h ^ Math.imul(entity + 1, 0x85ebca77));
  h = fmix32(h ^ Math.imul(counter + 1, 0xc2b2ae3d));
  h = fmix32(h ^ Math.imul(lane + 1, 0x27d4eb2f));
  return h;
}

/** Uniform double in the open interval (0, 1) with 53 random bits. */
export function uniform(seed: number, stream: number, entity: number, counter: number): number {
  const a = u32At(seed, stream, entity, counter, 0) >>> 5; // 27 bits
  const b = u32At(seed, stream, entity, counter, 1) >>> 6; // 26 bits
  return (a * 67108864 + b + 0.5) / 9007199254740992;
}
