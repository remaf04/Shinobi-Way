import { describe, expect, it } from 'vitest';
import { act, beginTurn, blockedReason, chooseEnemyAction, createBattle } from '../src/game/engine';
import { elements, enemies, getEnemy, getJutsu } from '../src/game/data';
import { enemyCombatant, playerCombatant } from '../src/game/formulas';
import type { Action, BattleState, ElementId } from '../src/game/types';
import { newSave, withElement } from '../src/state/save';

type Policy = (s: BattleState) => Action;
const cast = (s: BattleState): Action | null => {
  const a: Action = { type: 'jutsu', jutsuId: s.player.jutsu[0] };
  return blockedReason(s.player, a) ? null : a;
};
const onlyAttack: Policy = () => ({ type: 'attack' });
const neverCharge: Policy = (s) => cast(s) ?? onlyAttack(s);
/** Cast when ready. On cooldown, charge if the next cast is not paid for, unless a normal hit should win. */
const mixed: Policy = (s) =>
  cast(s) ?? (s.player.cp < getJutsu(s.player.jutsu[0]).cp && s.enemy.hp > s.player.attack ? { type: 'charge' } : onlyAttack(s));

function simulate(element: ElementId, enemyId: string, policy: Policy, n = 600) {
  let wins = 0, turns = 0;
  for (let seed = 0; seed < n; seed++) {
    let s = createBattle(playerCombatant(withElement(newSave(), element)), enemyCombatant(getEnemy(enemyId)), seed * 7919 + 1);
    while (s.phase !== 'won' && s.phase !== 'lost') {
      s = beginTurn(s).state;
      if (s.phase === 'playerInput') { turns++; s = act(s, policy(s)).state; }
      else if (s.phase === 'enemyInput') { const p = chooseEnemyAction(s); s = act(p.state, p.action).state; }
    }
    if (s.phase === 'won') wins++;
  }
  return { win: (100 * wins) / n, turns: turns / n };
}

const average = (enemyId: string, policy: Policy) => {
  const all = elements.map((e) => simulate(e.id, enemyId, policy));
  return { win: all.reduce((a, x) => a + x.win, 0) / 5, turns: all.reduce((a, x) => a + x.turns, 0) / 5, all };
};

describe('balance targets (spec 14), level 1', () => {
  const r = Object.fromEntries(enemies.map((e) => [e.id, average(e.id, mixed)]));
  it('reports win rates', () => {
    for (const e of enemies) {
      const x = r[e.id];
      console.log(`${e.name.padEnd(15)} ${x.win.toFixed(0).padStart(3)}% in ${x.turns.toFixed(1)} turns | ` +
        elements.map((el, i) => `${el.id} ${x.all[i].win.toFixed(0)}%`).join(', ') +
        ` | no charge ${average(e.id, neverCharge).win.toFixed(0)}% | attack only ${average(e.id, onlyAttack).win.toFixed(0)}%`);
    }
  });
  it('rewards using all three actions', () => {
    const [m, n, a] = [mixed, neverCharge, onlyAttack].map((p) => average('road_bandit', p).win);
    expect(m).toBeGreaterThanOrEqual(n + 5);
    expect(n).toBeGreaterThan(a);
  });
  it('hits the difficulty bands', () => {
    expect(r.straw_sentinel.win).toBeGreaterThan(90);
    expect(r.road_bandit.win).toBeGreaterThanOrEqual(60);
    expect(r.road_bandit.win).toBeLessThanOrEqual(85);
    expect(r.gorou_redhorn.win).toBeLessThan(15);
    expect(r.road_bandit.turns).toBeGreaterThanOrEqual(6);
    expect(r.road_bandit.turns).toBeLessThanOrEqual(14);
  });
});
