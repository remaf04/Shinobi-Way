import { expect, it } from 'vitest';
import { getEnemy, getMission } from '../src/game/data';
import { act, createBattle, nextFight } from '../src/game/engine';
import { damage, enemyCombatant, playerCombatant } from '../src/game/formulas';
import { buy, buyBlocked, equip, missionReward, unequipJutsu } from '../src/game/village';
import { newSave, normalize } from '../src/state/save';

const rich = { ...newSave(), level: 20, gold: 9999 };

it('checks level and gold, charges once, and equips what it sells', () => {
  expect(buyBlocked(newSave(), 'weapon', 'courier_tanto')).toBe('level');
  expect(buyBlocked({ ...newSave(), level: 2, gold: 99 }, 'weapon', 'courier_tanto')).toBe('gold');
  const after = buy({ ...newSave(), level: 2, gold: 100 }, 'weapon', 'courier_tanto');
  expect(after).toMatchObject({ gold: 0, weapon: 'courier_tanto', ownedWeapons: ['training_kunai', 'courier_tanto'] });
  expect(buy(after, 'weapon', 'courier_tanto')).toBe(after);
  expect(equip(after, 'weapon', 'training_kunai').weapon).toBe('training_kunai');
  expect(equip(after, 'weapon', 'gate_katana')).toBe(after);
});

it('teaches only the own element and body techniques', () => {
  expect(buyBlocked(rich, 'jutsu', 'drowned_bell')).toBe('element');
  expect(buyBlocked(rich, 'jutsu', 'kiln_dragon')).toBeNull();
  expect(buyBlocked(rich, 'jutsu', 'heel_drop')).toBeNull();
});

it('keeps between one and four jutsu equipped', () => {
  const five = ['kiln_dragon', 'ash_serpents', 'heel_drop', 'shadow_rush'].reduce((s, id) => buy(s, 'jutsu', id), rich);
  expect(five.equippedJutsu).toEqual(['ember_fan', 'kiln_dragon', 'ash_serpents', 'heel_drop']);
  expect(five.learnedJutsu).toHaveLength(5);
  expect(equip(unequipJutsu(five, 'ember_fan'), 'jutsu', 'shadow_rush').equippedJutsu).toContain('shadow_rush');
  expect(unequipJutsu(newSave(), 'ember_fan').equippedJutsu).toEqual(['ember_fan']);
});

it('adds up a mission\'s pay', () => {
  const m = getMission('m_toll_road');
  expect(missionReward(m)).toEqual({ xp: m.reward.xp + 30, gold: m.reward.gold + 25 });
});

it('rests between fights: part of HP and CP back, statuses gone, cooldowns kept', () => {
  const player = { ...playerCombatant(newSave()), hp: 50, cp: 90, cooldowns: { ember_fan: 1 }, statuses: [{ id: 'burn' as const, turns: 2, amount: 8 }], gauge: 400 };
  const first = createBattle(player, enemyCombatant(getEnemy('road_bandit')), 1);
  const s = nextFight({ ...first, phase: 'won' }, enemyCombatant(getEnemy('storm_courier')));
  expect(s.phase).toBe('turnStart');
  expect(s.enemy.name).toBe('Storm Courier');
  expect(s.player).toMatchObject({ hp: 130, cp: 100, gauge: 0, statuses: [], cooldowns: { ember_fan: 1 } });
});

it('gives the jutsu bonus, but no matchup, to body techniques', () => {
  const p = { ...playerCombatant(newSave()), jutsuBonus: 50, dodge: 0 };
  const e = { ...enemyCombatant(getEnemy('road_bandit')), defense: 0, dodge: -100 };
  expect(damage(p, e, 100, null, false, 1, true)).toBe(36);
  expect(damage(p, e, 100, null, false, 1)).toBe(24);
  const s = { ...createBattle({ ...p, jutsu: ['heel_drop'] }, e, 1), phase: 'playerInput' as const };
  expect(act(s, { type: 'jutsu', jutsuId: 'heel_drop' }).events.find((x) => x.type === 'hit')).toMatchObject({ matchup: 1 });
});

it('upgrades version 1 saves: progress stays, foreign jutsu go, the opening screen shows once', () => {
  const v1 = { version: 1, name: 'Ren', level: 3, xp: 10, gold: 80, statPoints: 4, element: 'water', learnedJutsu: ['ember_fan', 'undertow_palm'], equippedJutsu: ['undertow_palm'] };
  expect(normalize(v1)).toMatchObject({ version: 2, created: false, level: 3, xp: 10, gold: 80, learnedJutsu: ['undertow_palm'], equippedJutsu: ['undertow_palm'], missionWins: {} });
  const done = { ...normalize(v1), created: true, missionWins: { m_toll_road: 2, gone: 1 } };
  expect(normalize(done).missionWins).toEqual({ m_toll_road: 2 });
  expect(normalize(done).created).toBe(true);
});
