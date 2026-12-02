/*
 * Deterministic math for the simulation engine (ADR-002).
 *
 * exp() and log() are ports of fdlibm's e_exp.c and e_log.c, taken from
 * https://netlib.org/fdlibm/ and translated to TypeScript. They use only
 * IEEE-754 double + - * / and integer bit operations, which ECMAScript
 * specifies exactly, so results are bit-identical on every JS engine.
 *
 * Original notice, preserved as required:
 * ====================================================
 * Copyright (C) 1993, 2004 by Sun Microsystems, Inc. All rights reserved.
 *
 * Developed at SunSoft, a Sun Microsystems, Inc. business.
 * Permission to use, copy, modify, and distribute this
 * software is freely granted, provided that this notice
 * is preserved.
 * ====================================================
 */

// Explicit little-endian access, so the byte order of the host never matters.
const dv = new DataView(new ArrayBuffer(8));
const hiWord = (): number => dv.getUint32(4, true);
const loWord = (): number => dv.getUint32(0, true);
const setHi = (v: number): void => dv.setUint32(4, v >>> 0, true);
const put = (x: number): void => dv.setFloat64(0, x, true);
const get = (): number => dv.getFloat64(0, true);

const ln2HI = 6.93147180369123816490e-01;
const ln2LO = 1.90821492927058770002e-10;
const invln2 = 1.44269504088896338700e+00;
const twom1000 = 9.33263618503218878990e-302;
const o_threshold = 7.09782712893383973096e+02;
const u_threshold = -7.45133219101941108420e+02;
const P1 = 1.66666666666666019037e-01;
const P2 = -2.77777777770155933842e-03;
const P3 = 6.61375632143793436117e-05;
const P4 = -1.65339022054652515390e-06;
const P5 = 4.13813679705723846039e-08;

/** e^x. Port of fdlibm __ieee754_exp. */
export function exp(x: number): number {
  put(x);
  let hx = hiWord();
  const lx = loWord();
  const xsb = hx >>> 31;
  hx &= 0x7fffffff;

  if (hx >= 0x40862e42) {
    if (hx >= 0x7ff00000) {
      if (((hx & 0xfffff) | lx) !== 0) return x + x; // NaN
      return xsb === 0 ? x : 0; // exp(+-inf) = {inf, 0}
    }
    if (x > o_threshold) return Infinity;
    if (x < u_threshold) return 0;
  }

  let hi = 0;
  let lo = 0;
  let k = 0;
  if (hx > 0x3fd62e42) {
    if (hx < 0x3ff0a2b2) {
      if (xsb === 0) { hi = x - ln2HI; lo = ln2LO; k = 1; }
      else { hi = x + ln2HI; lo = -ln2LO; k = -1; }
    } else {
      k = (invln2 * x + (xsb === 0 ? 0.5 : -0.5)) | 0;
      const t = k;
      hi = x - t * ln2HI;
      lo = t * ln2LO;
    }
    x = hi - lo;
  } else if (hx < 0x3e300000) {
    return 1 + x;
  }

  const t = x * x;
  const c = x - t * (P1 + t * (P2 + t * (P3 + t * (P4 + t * P5))));
  if (k === 0) return 1 - ((x * c) / (c - 2.0) - x);
  const y = 1 - ((lo - (x * c) / (2.0 - c)) - hi);
  put(y);
  if (k >= -1021) {
    setHi(hiWord() + (k << 20));
    return get();
  }
  setHi(hiWord() + ((k + 1000) << 20));
  return get() * twom1000;
}

const two54 = 1.80143985094819840000e+16;
const Lg1 = 6.666666666666735130e-01;
const Lg2 = 3.999999999940941908e-01;
const Lg3 = 2.857142874366239149e-01;
const Lg4 = 2.222219843214978396e-01;
const Lg5 = 1.818357216161805012e-01;
const Lg6 = 1.531383769920937332e-01;
const Lg7 = 1.479819860511658591e-01;

/** Natural logarithm. Port of fdlibm __ieee754_log. */
export function log(x: number): number {
  put(x);
  let hx = hiWord() | 0;
  const lx = loWord();
  let k = 0;
  if (hx < 0x00100000) {
    if (((hx & 0x7fffffff) | lx) === 0) return -Infinity; // log(+-0)
    if (hx < 0) return NaN; // log(negative)
    k -= 54;
    x *= two54; // subnormal: scale up
    put(x);
    hx = hiWord() | 0;
  }
  if (hx >= 0x7ff00000) return x + x;
  k += (hx >> 20) - 1023;
  hx &= 0x000fffff;
  const i0 = (hx + 0x95f64) & 0x100000;
  put(x);
  setHi(hx | (i0 ^ 0x3ff00000)); // normalize x or x/2
  x = get();
  k += i0 >> 20;
  const f = x - 1.0;
  if ((0x000fffff & (2 + hx)) < 3) { // |f| < 2**-20
    if (f === 0) {
      if (k === 0) return 0;
      return k * ln2HI + k * ln2LO;
    }
    const R0 = f * f * (0.5 - 0.3333333333333333 * f);
    if (k === 0) return f - R0;
    return k * ln2HI - ((R0 - k * ln2LO) - f);
  }
  const s = f / (2.0 + f);
  const dk = k;
  const z = s * s;
  let i = hx - 0x6147a;
  const w = z * z;
  const j = 0x6b851 - hx;
  const t1 = w * (Lg2 + w * (Lg4 + w * Lg6));
  const t2 = z * (Lg1 + w * (Lg3 + w * (Lg5 + w * Lg7)));
  i |= j;
  const R = t2 + t1;
  if (i > 0) {
    const hfsq = 0.5 * f * f;
    if (k === 0) return f - (hfsq - s * (hfsq + R));
    return dk * ln2HI - ((hfsq - (s * (hfsq + R) + dk * ln2LO)) - f);
  }
  if (k === 0) return f - s * (f - R);
  return dk * ln2HI - ((s * (f - R) - dk * ln2LO) - f);
}

/**
 * Inverse of the standard normal CDF (Acklam's rational approximation,
 * relative error below 1.15e-9). One uniform in, one normal out, so each
 * sample costs a fixed number of random draws. Uses only log, sqrt and
 * arithmetic.
 */
export function invNorm(p: number): number {
  const a1 = -3.969683028665376e+01, a2 = 2.209460984245205e+02, a3 = -2.759285104469687e+02;
  const a4 = 1.383577518672690e+02, a5 = -3.066479806614716e+01, a6 = 2.506628277459239e+00;
  const b1 = -5.447609879822406e+01, b2 = 1.615858368580409e+02, b3 = -1.556989798598866e+02;
  const b4 = 6.680131188771972e+01, b5 = -1.328068155288572e+01;
  const c1 = -7.784894002430293e-03, c2 = -3.223964580411365e-01, c3 = -2.400758277161838e+00;
  const c4 = -2.549732539343734e+00, c5 = 4.374664141464968e+00, c6 = 2.938163982698783e+00;
  const d1 = 7.784695709041462e-03, d2 = 3.224671290700398e-01, d3 = 2.445134137142996e+00;
  const d4 = 3.754408661907416e+00;
  const plow = 0.02425;
  if (p < plow) {
    const q = Math.sqrt(-2 * log(p));
    return (((((c1 * q + c2) * q + c3) * q + c4) * q + c5) * q + c6) /
      ((((d1 * q + d2) * q + d3) * q + d4) * q + 1);
  }
  if (p > 1 - plow) {
    const q = Math.sqrt(-2 * log(1 - p));
    return -(((((c1 * q + c2) * q + c3) * q + c4) * q + c5) * q + c6) /
      ((((d1 * q + d2) * q + d3) * q + d4) * q + 1);
  }
  const q = p - 0.5;
  const r = q * q;
  return (((((a1 * r + a2) * r + a3) * r + a4) * r + a5) * r + a6) * q /
    (((((b1 * r + b2) * r + b3) * r + b4) * r + b5) * r + 1);
}

/** Raw bits of a double as [hi, lo], for hashing results. */
export function bits(x: number): [number, number] {
  put(x);
  return [hiWord(), loWord()];
}
