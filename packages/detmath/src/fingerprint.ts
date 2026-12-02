/** Rolling hash (two FNV-1a lanes) for output fingerprints. Integer ops only. */
export class Fingerprint {
  private a = 0x811c9dc5;
  private b = 0x01000193 ^ 0x5bd1e995;

  addU32(v: number): void {
    v >>>= 0;
    for (let i = 0; i < 4; i++) {
      const byte = (v >>> (i * 8)) & 0xff;
      this.a = Math.imul(this.a ^ byte, 0x01000193) >>> 0;
      this.b = Math.imul(this.b ^ byte, 0x5bd1e995) >>> 0;
      this.b ^= this.b >>> 15;
    }
  }

  /** Adds a non-negative integer below 2^53 exactly. */
  addInt(v: number): void {
    this.addU32(v % 4294967296);
    this.addU32(Math.floor(v / 4294967296));
  }

  hex(): string {
    const h = (n: number) => (n >>> 0).toString(16).padStart(8, "0");
    return h(this.a) + h(this.b);
  }
}
