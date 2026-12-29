/** Mulberry32. The generator state is a plain number, so it can live inside the battle state (spec 8). */
export function nextRandom(holder: { rng: number }): number {
  holder.rng = (holder.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(holder.rng ^ (holder.rng >>> 15), 1 | holder.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** True `pct` percent of the time. */
export const rollPct = (holder: { rng: number }, pct: number) => nextRandom(holder) * 100 < pct;
