import { act, beginTurn, blockedReason, chooseEnemyAction, createBattle, nextFight } from '../src/game/engine';
import { getEnemy, getJutsu } from '../src/game/data';
import { enemyCombatant, matchup, noAffinity, playerCombatant } from '../src/game/formulas';
import type { Action, BattleState, ElementId, Mission } from '../src/game/types';
import { newSave, withElement, type Save } from '../src/state/save';

export type Policy = (s: BattleState) => Action;
const cast = (s: BattleState): Action | null => {
  const a: Action = { type: 'jutsu', jutsuId: s.player.jutsu[0] };
  return blockedReason(s.player, a) ? null : a;
};
export const onlyAttack: Policy = () => ({ type: 'attack' });
export const neverCharge: Policy = (s) => cast(s) ?? onlyAttack(s);
/** Cast when ready. On cooldown, charge if the next cast is not paid for, unless a normal hit should win. */
export const mixed: Policy = (s) =>
  cast(s) ?? (s.player.cp < getJutsu(s.player.jutsu[0]).cp && s.enemy.hp > s.player.attack ? { type: 'charge' } : onlyAttack(s));

/** Cast the hardest-hitting jutsu that is ready. Otherwise charge if short of CP, or attack. */
export const skilled: Policy = (s) => {
  const p = s.player;
  const worth = (id: string) => getJutsu(id).power * matchup(getJutsu(id).element, s.enemy.element);
  const ready = p.jutsu.filter((id) => !blockedReason(p, { type: 'jutsu', jutsuId: id })).sort((a, b) => worth(b) - worth(a));
  if (ready.length) return { type: 'jutsu', jutsuId: ready[0] };
  const cheapest = Math.min(...p.jutsu.map((id) => getJutsu(id).cp));
  return p.cp < Math.max(cheapest, p.maxCp * 0.4) && s.enemy.hp > p.attack ? { type: 'charge' } : { type: 'attack' };
};

function finish(s: BattleState, policy: Policy): BattleState {
  while (s.phase !== 'won' && s.phase !== 'lost') {
    s = beginTurn(s).state;
    if (s.phase === 'playerInput') s = act(s, policy(s)).state;
    else if (s.phase === 'enemyInput') { const p = chooseEnemyAction(s); s = act(p.state, p.action).state; }
  }
  return s;
}

export function playMission(save: Save, m: Mission, seed: number): boolean {
  const foes = m.enemies.map((f) => enemyCombatant(getEnemy(f.id), f.level));
  let s = finish(createBattle(playerCombatant(save), foes[0], seed * 7919), skilled);
  for (const foe of foes.slice(1)) if (s.phase === 'won') s = finish(nextFight(s, foe), skilled);
  return s.phase === 'won';
}

export interface Setup { level?: number; points?: Partial<Record<ElementId, number>>; n?: number; enemyLevel?: number; policy?: Policy }

export function simulate(element: ElementId, enemyId: string, { level = 1, points = {}, n = 600, enemyLevel, policy = mixed }: Setup = {}) {
  let wins = 0, turns = 0;
  const build = { ...withElement(newSave(), element), level, affinity: { ...noAffinity(), ...points } };
  for (let seed = 0; seed < n; seed++) {
    let s = createBattle(playerCombatant(build), enemyCombatant(getEnemy(enemyId), enemyLevel), seed * 7919 + 1);
    while (s.phase !== 'won' && s.phase !== 'lost') {
      s = beginTurn(s).state;
      if (s.phase === 'playerInput') { turns++; s = act(s, policy(s)).state; }
      else if (s.phase === 'enemyInput') { const p = chooseEnemyAction(s); s = act(p.state, p.action).state; }
    }
    if (s.phase === 'won') wins++;
  }
  return { win: (100 * wins) / n, turns: turns / n };
}
