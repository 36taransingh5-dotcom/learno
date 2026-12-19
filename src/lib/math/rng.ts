/** Small seeded random number generator (mulberry32), so questions are reproducible. */
export type Rng = {
  /** Float in [0, 1). */
  next(): number;
  /** Integer in [min, max], inclusive. */
  int(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
  /** Integer in [min, max] that is not in `exclude`. */
  intExcept(min: number, max: number, exclude: readonly number[]): number;
  shuffle<T>(items: readonly T[]): T[];
};

export function createRng(seed: number): Rng {
  // Scramble the seed (murmur3 finaliser) so nearby seeds give unrelated sequences.
  let a = seed >>> 0;
  a = Math.imul(a ^ (a >>> 16), 0x85ebca6b) >>> 0;
  a = Math.imul(a ^ (a >>> 13), 0xc2b2ae35) >>> 0;
  a = (a ^ (a >>> 16)) >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => {
    if (max < min) throw new RangeError(`int(${min}, ${max})`);
    return min + Math.floor(next() * (max - min + 1));
  };
  return {
    next,
    int,
    pick: (items) => {
      if (items.length === 0) throw new RangeError("pick from empty list");
      return items[Math.floor(next() * items.length)];
    },
    intExcept: (min, max, exclude) => {
      const options: number[] = [];
      for (let i = min; i <= max; i++) if (!exclude.includes(i)) options.push(i);
      if (options.length === 0) throw new RangeError("intExcept has no options");
      return options[Math.floor(next() * options.length)];
    },
    shuffle: (items) => {
      const out = [...items];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
}

/** A fresh seed for production use (not for tests). */
export function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 32);
}
