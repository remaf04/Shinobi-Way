import { balance as b } from './data';
import { noAffinity } from './formulas';
import type { Affinity, ElementId, Reward } from './types';

/** The part of a save that levelling changes. */
export interface Progress { level: number; xp: number; gold: number; statPoints: number; affinity: Affinity }

/** Spec 10: XP needed to go from `level` to the next one. */
export const xpToNext = (level: number) => b.xpCurve.linear * level + b.xpCurve.quadratic * level * level;
/** Every point a fighter of this level has ever earned, spent or not. */
export const totalPoints = (level: number) => b.statPointsPerLevel * (level - 1);
export const spentPoints = (a: Affinity) => Object.values(a).reduce((sum, n) => sum + n, 0);

export function gainReward<T extends Progress>(p: T, reward: Reward): T {
  let { level, xp, statPoints } = p;
  xp += reward.xp;
  while (level < b.maxLevel && xp >= xpToNext(level)) {
    xp -= xpToNext(level);
    level += 1;
    statPoints += b.statPointsPerLevel;
  }
  if (level >= b.maxLevel) xp = 0;
  return { ...p, level, xp, statPoints, gold: p.gold + reward.gold };
}

export function spendPoint<T extends Progress>(p: T, element: ElementId): T {
  if (p.statPoints <= 0) return p;
  return { ...p, statPoints: p.statPoints - 1, affinity: { ...p.affinity, [element]: p.affinity[element] + 1 } };
}

export const refundPoints = <T extends Progress>(p: T): T =>
  ({ ...p, statPoints: totalPoints(p.level), affinity: noAffinity() });
