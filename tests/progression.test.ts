import { expect, it } from 'vitest';
import { balance, getEnemy } from '../src/game/data';
import { enemyCombatant, enemyReward, noAffinity } from '../src/game/formulas';
import { gainReward, refundPoints, spendPoint, totalPoints, xpToNext } from '../src/game/progression';
import { newSave, normalize } from '../src/state/save';

it('follows the XP curve and carries extra XP over several levels', () => {
  expect([1, 2, 19].map(xpToNext)).toEqual([50, 120, 4370]);
  expect(gainReward(newSave(), { xp: 49, gold: 5 })).toMatchObject({ level: 1, xp: 49, gold: 5, statPoints: 0 });
  expect(gainReward(newSave(), { xp: 180, gold: 0 })).toMatchObject({ level: 3, xp: 10, statPoints: 4 });
});

it('stops at the level cap but still pays gold', () => {
  const capped = gainReward(newSave(), { xp: 1e6, gold: 1 });
  expect(capped).toMatchObject({ level: balance.maxLevel, xp: 0, gold: 1, statPoints: totalPoints(balance.maxLevel) });
  expect(gainReward(capped, { xp: 99, gold: 1 })).toMatchObject({ level: balance.maxLevel, xp: 0, gold: 2 });
});

it('spends points one at a time, never below zero, and refunds them all', () => {
  let s = { ...newSave(), level: 2, statPoints: 2 };
  for (let i = 0; i < 5; i++) s = spendPoint(s, 'wind');
  expect(s).toMatchObject({ statPoints: 0, affinity: { wind: 2 } });
  expect(refundPoints(s)).toMatchObject({ statPoints: 2, affinity: noAffinity() });
});

it('scales enemies and rewards up from their base level, never down', () => {
  const bandit = getEnemy('road_bandit');
  expect(enemyCombatant(bandit, 3)).toMatchObject({ level: 3, maxHp: 340, maxCp: 120, attack: 29, agility: 20 });
  expect(enemyReward(bandit, 3)).toEqual({ xp: 60, gold: 50 });
  expect(enemyCombatant(getEnemy('gorou_redhorn'), 1)).toEqual(enemyCombatant(getEnemy('gorou_redhorn')));
});

it('repairs saves with impossible progress', () => {
  const bad = { ...newSave(), level: 3, xp: 9999, statPoints: 50, affinity: { ...noAffinity(), fire: -2 } };
  expect(normalize(bad)).toMatchObject({ level: 3, xp: 209, statPoints: 4, affinity: noAffinity() });
  const good = { ...newSave(), level: 3, statPoints: 1, affinity: { ...noAffinity(), fire: 3 } };
  expect(normalize(good)).toEqual(good);
});
