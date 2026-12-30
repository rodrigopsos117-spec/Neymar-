// Deterministic Mulberry32 PRNG stored inside CareerState for reproducible, honest simulations

export interface Rng {
  next: () => number; // [0, 1)
  range: (min: number, max: number) => number;
  int: (min: number, max: number) => number;
  chance: (probability: number) => boolean;
  pick: <T>(items: readonly T[]) => T;
  getState: () => number;
}

export function createRng(initialState: number): Rng {
  let state = initialState >>> 0;

  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const range = (min: number, max: number) => min + next() * (max - min);

  const int = (min: number, max: number) =>
    Math.floor(range(min, max + 1));

  const chance = (probability: number) => next() < Math.max(0, Math.min(1, probability));

  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) {
      throw new Error('Cannot pick from empty array');
    }
    return items[Math.floor(next() * items.length)];
  };

  return {
    next,
    range,
    int,
    chance,
    pick,
    getState: () => state,
  };
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}
