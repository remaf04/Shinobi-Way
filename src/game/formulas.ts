import { balance as b, getElement, getOutfit, getStatus, getWeapon } from './data';
import type { Affinity, Combatant, ElementId, Enemy, Reward, StatusId } from './types';

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export const noAffinity = (): Affinity => ({ fire: 0, water: 0, wind: 0, lightning: 0, earth: 0 });

export interface PlayerBuild {
  name: string; level: number; element: ElementId; affinity: Affinity;
  weapon: string; outfit: string; equippedJutsu: string[];
}

const fresh = () => ({ gauge: 0, statuses: [], cooldowns: {}, stunWard: false });

/** Spec 2. */
export function playerCombatant(p: PlayerBuild): Combatant {
  const weapon = getWeapon(p.weapon);
  const outfit = getOutfit(p.outfit);
  const up = p.level - 1;
  const per = b.perAffinity;
  const maxHp = Math.round((b.base.hp + b.perLevel.hp * up + outfit.hp) * (1 + (per.earth.hpPct * p.affinity.earth) / 100));
  const maxCp = b.base.cp + b.perLevel.cp * up + per.water.cp * p.affinity.water + outfit.cp;
  return {
    side: 'player', name: p.name, level: p.level, element: p.element,
    maxHp, maxCp, hp: maxHp, cp: maxCp,
    attack: b.base.attack + b.perLevel.attack * up + weapon.attack,
    defense: outfit.defense,
    agility: Math.max(1, b.base.agility + b.perLevel.agility * up + Math.floor(per.wind.agility * p.affinity.wind) + weapon.agility + outfit.agility),
    crit: b.base.crit + per.lightning.crit * p.affinity.lightning + weapon.crit,
    dodge: b.base.dodge + per.wind.dodge * p.affinity.wind + outfit.dodge,
    damageBonus: per.fire.damagePct * p.affinity.fire,
    jutsuBonus: per.water.jutsuPct * p.affinity.water,
    critBonus: per.lightning.critDamagePct * p.affinity.lightning,
    affinity: { ...p.affinity }, jutsu: [...p.equippedJutsu], weaponStatus: weapon.status, ai: null,
    ...fresh(),
  };
}

/** Enemies never fight below the level in their data (spec 2). */
export const enemyLevel = (e: Enemy, level: number) => Math.max(e.level, level);

/** Spec 10: what beating this enemy at this level pays. */
export function enemyReward(e: Enemy, atLevel = e.level): Reward {
  const scale = 1 + (b.enemyRewardGrowthPct * (enemyLevel(e, atLevel) - e.level)) / 100;
  return { xp: Math.round(e.reward.xp * scale), gold: Math.round(e.reward.gold * scale) };
}

export function enemyCombatant(e: Enemy, atLevel = e.level): Combatant {
  const level = enemyLevel(e, atLevel);
  const up = level - e.level;
  const grow = b.enemyPerLevel;
  const hp = e.stats.hp + grow.hp * up;
  const cp = e.stats.cp + grow.cp * up;
  const { attack, defense, agility, crit, dodge } = e.stats;
  return {
    side: 'enemy', name: e.name, level, element: e.element,
    maxHp: hp, maxCp: cp, hp, cp, attack: attack + grow.attack * up, defense, agility: agility + grow.agility * up, crit, dodge, damageBonus: 0, jutsuBonus: 0, critBonus: 0, affinity: noAffinity(),
    jutsu: [...e.jutsu], weaponStatus: e.weaponStatus, ai: e.ai, ...fresh(),
  };
}

/** Spec 5: strong, weak or neutral. `null` is an attack with no element. */
export function matchup(attack: ElementId | null, defender: ElementId): number {
  if (!attack) return 1;
  if (getElement(attack).beats === defender) return b.matchup.strong;
  if (getElement(defender).beats === attack) return b.matchup.weak;
  return 1;
}

export function dodgeChance(attacker: Combatant, defender: Combatant): number {
  if (defender.statuses.some((s) => s.id === 'stun')) return 0;
  return clamp(defender.dodge + b.dodgePerAgilityGap * (defender.agility - attacker.agility), 0, b.dodgeCap);
}

export const critChance = (c: Combatant) => clamp(c.crit, 0, b.critCap);

/** Spec 5, step 4. Rounds once, at the end. */
export function damage(
  attacker: Combatant, defender: Combatant, power: number, element: ElementId | null, crit: boolean, variance: number, isJutsu = element !== null,
): number {
  const bonus = attacker.damageBonus + (isJutsu ? attacker.jutsuBonus : 0)
    + (element ? b.affinityJutsuPct * attacker.affinity[element] : 0);
  const raw = attacker.attack * (power / 100) * (1 + bonus / 100) * matchup(element, defender.element)
    * (crit ? b.critMultiplier + attacker.critBonus / 100 : 1) * variance * (b.defenseScale / (b.defenseScale + defender.defense));
  return Math.max(1, Math.round(raw));
}

/** Spec 6: the amount is fixed at the moment the status lands. */
export function statusAmount(id: StatusId, target: Combatant, hitDamage: number): number {
  const def = getStatus(id);
  if (def.basis === 'none') return 0;
  const basis = def.basis === 'hitDamage' ? hitDamage : target[def.basis];
  return Math.max(1, Math.round((basis * def.pct) / 100));
}

/** CP that charging would restore now, never past the maximum. */
export const chargeAmount = (c: Combatant) => Math.min(c.maxCp - c.cp, Math.round((c.maxCp * b.chargePctOfMaxCp) / 100));
