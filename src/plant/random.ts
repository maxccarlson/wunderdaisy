/**
 * Deterministic PRNG utilities (Mulberry32 + FNV-1a string mixing).
 * Guarantees reproducible specimens for any phenotype + seed while providing
 * subtle, natural variation across stems, leaves, bracts, and florets.
 */

export function hashString(input: string, seed = 2166136261): number {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mixSeed(base: number, salt: number | string): number {
  const saltNum = typeof salt === 'string' ? hashString(salt, base) : salt >>> 0;
  let h = (base ^ Math.imul(saltNum ^ 0x9e3779b9, 0x85ebca6b)) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

export class SeededRandom {
  private state: number;

  constructor(seed: number) {
    this.state = (seed >>> 0) || 1;
  }

  /** Returns a uniform float in [0, 1). */
  next(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Returns a float in [min, max). */
  range(min: number, max: number): number {
    return min + (max - min) * this.next();
  }

  /** Returns a signed float in [-amplitude, +amplitude). */
  signed(amplitude = 1): number {
    return (this.next() * 2 - 1) * amplitude;
  }

  /** Returns an integer in [min, maxInclusive]. */
  int(min: number, maxInclusive: number): number {
    return min + Math.floor(this.next() * (maxInclusive - min + 1));
  }

  /** Returns true with probability p in [0, 1]. */
  chance(p: number): boolean {
    return this.next() < p;
  }

  /** Softly clamped approximate Gaussian centered at 0 with spread ~sigma. */
  gaussian(sigma = 1): number {
    // Irwin-Hall approximation (sum of 4 uniforms - 2): fast, bounded, smooth
    const u = this.next() + this.next() + this.next() + this.next() - 2;
    return u * 0.8660254 * sigma;
  }

  /** Creates a deterministic independent child stream without disturbing sibling streams. */
  fork(salt: number | string): SeededRandom {
    return new SeededRandom(mixSeed(this.state, salt));
  }
}
