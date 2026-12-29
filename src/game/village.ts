import { balance, getEnemy, getJutsu, getOutfit, getWeapon } from './data';
import { enemyReward, type PlayerBuild } from './formulas';
import type { Progress } from './progression';
import type { Jutsu, Mission, Reward } from './types';

/** The part of a save that the shop and academy change. */
export interface Owner extends PlayerBuild, Progress { learnedJutsu: string[]; ownedWeapons: string[]; ownedOutfits: string[] }
export type Goods = 'weapon' | 'outfit' | 'jutsu';

const SHELF = { weapon: 'ownedWeapons', outfit: 'ownedOutfits', jutsu: 'learnedJutsu' } as const;
const find = { weapon: getWeapon, outfit: getOutfit, jutsu: getJutsu };

export const owns = (o: Owner, kind: Goods, id: string) => o[SHELF[kind]].includes(id);
/** Genin study their own element and techniques with no element (spec 11). */
export const canStudy = (o: Pick<Owner, 'element'>, j: Jutsu) => j.element === null || j.element === o.element;

/** Why something cannot be bought, or null if it can. */
export function buyBlocked(o: Owner, kind: Goods, id: string): 'owned' | 'element' | 'level' | 'gold' | null {
  if (owns(o, kind, id)) return 'owned';
  if (kind === 'jutsu' && !canStudy(o, getJutsu(id))) return 'element';
  const item = find[kind](id);
  if (o.level < item.levelReq) return 'level';
  return o.gold < item.price ? 'gold' : null;
}

/** Buys and equips. A new jutsu is equipped only if there is a free slot. */
export function buy<T extends Owner>(o: T, kind: Goods, id: string): T {
  if (buyBlocked(o, kind, id)) return o;
  const paid = { ...o, gold: o.gold - find[kind](id).price, [SHELF[kind]]: [...o[SHELF[kind]], id] };
  return kind === 'jutsu' && o.equippedJutsu.length >= balance.maxEquippedJutsu ? paid : equip(paid, kind, id);
}

export function equip<T extends Owner>(o: T, kind: Goods, id: string): T {
  if (!owns(o, kind, id)) return o;
  if (kind !== 'jutsu') return { ...o, [kind]: id };
  if (o.equippedJutsu.includes(id) || o.equippedJutsu.length >= balance.maxEquippedJutsu) return o;
  return { ...o, equippedJutsu: [...o.equippedJutsu, id] };
}

/** At least one jutsu always stays equipped. */
export function unequipJutsu<T extends Owner>(o: T, id: string): T {
  return o.equippedJutsu.length <= 1 ? o : { ...o, equippedJutsu: o.equippedJutsu.filter((x) => x !== id) };
}

/** Everything a mission pays: its own reward plus each enemy's. */
export function missionReward(m: Mission): Reward {
  return m.enemies.map((f) => enemyReward(getEnemy(f.id), f.level)).reduce(
    (sum, r) => ({ xp: sum.xp + r.xp, gold: sum.gold + r.gold }), m.reward);
}
