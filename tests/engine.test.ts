import { describe, expect, it } from 'vitest';
import { act, beginTurn, blockedReason, chooseEnemyAction, createBattle, previewOrder } from '../src/game/engine';
import { damage, dodgeChance, enemyCombatant, matchup, playerCombatant } from '../src/game/formulas';
import { getEnemy } from '../src/game/data';
import type { BattleState, Combatant } from '../src/game/types';
import { newSave, normalize, withElement } from '../src/state/save';

const player = (over: Partial<Combatant> = {}) => ({ ...playerCombatant(newSave()), ...over });
const enemy = (id = 'road_bandit', over: Partial<Combatant> = {}) => ({ ...enemyCombatant(getEnemy(id)), ...over });
/** A battle already waiting on the player. */
const ready = (p = player(), e = enemy(), seed = 1): BattleState => ({ ...createBattle(p, e, seed), phase: 'playerInput' });
const sure = { dodge: -100 };

describe('formulas', () => {
  it('derives level 1 and levelled stats', () => {
    expect(player()).toMatchObject({ maxHp: 200, maxCp: 100, attack: 24, defense: 10, agility: 20, crit: 5, dodge: 5 });
    const s = newSave();
    s.level = 5;
    s.affinity = { fire: 3, water: 2, wind: 4, lightning: 6, earth: 1 };
    expect(playerCombatant(s)).toMatchObject({ maxHp: 325, maxCp: 156, attack: 36, agility: 25, crit: 11, dodge: 7, damageBonus: 4.5, jutsuBonus: 3, critBonus: 12 });
  });
  it('matches the worked example in the spec', () => {
    expect(damage(player(), enemy(), 220, 'fire', false, 1)).toBe(60);
  });
  it('applies the element cycle', () => {
    expect(matchup('fire', 'wind')).toBe(1.25);
    expect(matchup('wind', 'fire')).toBe(0.8);
    expect(matchup('fire', 'earth')).toBe(1);
    expect(matchup(null, 'wind')).toBe(1);
  });
  it('clamps dodge and removes it from stunned fighters', () => {
    expect(dodgeChance(player({ agility: 1 }), enemy('storm_courier', { agility: 200 }))).toBe(40);
    expect(dodgeChance(player({ agility: 200 }), enemy())).toBe(0);
    expect(dodgeChance(player(), enemy('storm_courier', { statuses: [{ id: 'stun', turns: 1, amount: 0 }] }))).toBe(0);
  });
});

describe('turn order', () => {
  it('gives the player ties and faster fighters more turns', () => {
    expect(previewOrder(createBattle(player({ agility: 20 }), enemy('road_bandit', { agility: 20 }), 1), 4)).toEqual(['player', 'enemy', 'player', 'enemy']);
    const order = previewOrder(createBattle(player({ agility: 20 }), enemy('road_bandit', { agility: 30 }), 1), 50);
    expect(order.filter((x) => x === 'enemy')).toHaveLength(30);
  });
  it('previews exactly what then happens', () => {
    let s = createBattle(player({ hp: 9999 }), enemy('storm_courier', { hp: 9999 }), 1);
    const expected = previewOrder(s, 12);
    const seen = expected.map(() => {
      s = { ...beginTurn(s).state, phase: 'turnStart' };
      return s.active;
    });
    expect(seen).toEqual(expected);
  });
});

describe('actions', () => {
  it('spends CP and keeps a jutsu on cooldown for exactly n of the user\'s turns', () => {
    let s = act(ready(player({ agility: 1000 }), enemy('road_bandit', { hp: 9999, agility: 1 })), { type: 'jutsu', jutsuId: 'ember_fan' }).state;
    expect(s.player.cp).toBe(60);
    s = beginTurn(s).state;
    expect(blockedReason(s.player, { type: 'jutsu', jutsuId: 'ember_fan' })).toBe('cooldown');
    expect(() => act(s, { type: 'jutsu', jutsuId: 'ember_fan' })).toThrow();
    s = beginTurn(act(s, { type: 'attack' }).state).state;
    expect(blockedReason(s.player, { type: 'jutsu', jutsuId: 'ember_fan' })).toBeNull();
  });
  it('charges 60% of max CP, never past the cap, and clears drain', () => {
    const drained = player({ cp: 10, statuses: [{ id: 'drain', turns: 3, amount: 10 }] });
    const after = act(ready(drained), { type: 'charge' }).state.player;
    expect(after.cp).toBe(70);
    expect(after.statuses).toEqual([]);
    expect(act(ready(player({ cp: 90 })), { type: 'charge' }).state.player.cp).toBe(100);
  });
  it('rejects a jutsu that costs too much', () => {
    expect(blockedReason(player({ cp: 39 }), { type: 'jutsu', jutsuId: 'ember_fan' })).toBe('cp');
  });
  it('ends the battle on a knockout and applies no status after it', () => {
    const { state, events } = act(ready(player(), enemy('road_bandit', { hp: 1, ...sure })), { type: 'attack' });
    expect(state.phase).toBe('won');
    expect(events.map((e) => e.type)).toEqual(['use', 'hit', 'ko']);
  });
});

describe('statuses', () => {
  const burning = { id: 'burn', turns: 1, amount: 8 } as const;
  it('ticks at the start of the turn, then expires', () => {
    const { state, events } = beginTurn(createBattle(player({ statuses: [{ ...burning }] }), enemy(), 1));
    expect(state.player.hp).toBe(192);
    expect(state.player.statuses).toEqual([]);
    expect(events.map((e) => e.type)).toEqual(['turn', 'tick', 'expire']);
  });
  it('can lose the battle to burn', () => {
    expect(beginTurn(createBattle(player({ hp: 5, statuses: [{ ...burning }] }), enemy(), 1)).state.phase).toBe('lost');
  });
  it('stun skips one turn, then wards until the victim acts', () => {
    const s = beginTurn(createBattle(player({ statuses: [{ id: 'stun', turns: 1, amount: 0 }] }), enemy(), 1)).state;
    expect(s.phase).toBe('turnStart');
    expect(s.player).toMatchObject({ stunWard: true, statuses: [] });
    const hit = act(
      { ...s, phase: 'enemyInput', active: 'enemy', player: { ...s.player, ...sure }, enemy: { ...s.enemy, weaponStatus: { id: 'stun', chance: 100 } } },
      { type: 'attack' },
    );
    expect(hit.events.at(-1)?.type).toBe('resist');
    expect(act({ ...hit.state, phase: 'playerInput', active: 'player' }, { type: 'charge' }).state.player.stunWard).toBe(false);
  });
  it('reapplying refreshes the duration and keeps the larger amount', () => {
    const p = player({ weaponStatus: { id: 'bleed', chance: 100 } });
    const e = enemy('road_bandit', { ...sure, statuses: [{ id: 'bleed', turns: 1, amount: 50 }] });
    expect(act(ready(p, e), { type: 'attack' }).state.enemy.statuses).toEqual([{ id: 'bleed', turns: 2, amount: 50 }]);
  });
});

describe('determinism and AI', () => {
  it('replays the same battle from the same seed without mutating its input', () => {
    const run = () => {
      let s = createBattle(player(), enemy(), 42);
      const start = JSON.stringify(s);
      const first = s;
      const log: string[] = [];
      for (let i = 0; i < 100 && s.phase !== 'won' && s.phase !== 'lost'; i++) {
        let step = beginTurn(s);
        log.push(JSON.stringify(step.events));
        if (step.state.phase === 'playerInput') step = act(step.state, { type: 'attack' });
        else if (step.state.phase === 'enemyInput') {
          const pick = chooseEnemyAction(step.state);
          step = act(pick.state, pick.action);
        }
        s = step.state;
      }
      expect(JSON.stringify(first)).toBe(start);
      return log.join();
    };
    expect(run()).toBe(run());
  });
  it('an enemy without jutsu only attacks', () => {
    const s: BattleState = { ...createBattle(player(), enemy('straw_sentinel'), 3), phase: 'enemyInput', active: 'enemy' };
    expect(chooseEnemyAction(s).action).toEqual({ type: 'attack' });
  });
});

describe('save', () => {
  it('survives junk, unknown ids and a round trip', () => {
    expect(normalize('junk')).toEqual(newSave());
    expect(normalize({ version: 1, weapon: 'gone', equippedJutsu: ['gone'], element: 'water', sandbox: null })).toMatchObject({
      weapon: 'training_kunai', equippedJutsu: ['undertow_palm'], element: 'water', sandbox: { enemyId: 'road_bandit', speed: 1 },
    });
    const s = withElement(newSave(), 'earth');
    expect(s.equippedJutsu).toEqual(['stone_knuckle']);
    expect(normalize(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
});
