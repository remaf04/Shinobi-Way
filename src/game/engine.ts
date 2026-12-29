import { balance, getJutsu, getStatus } from './data';
import { chargeAmount, critChance, damage, dodgeChance, matchup, statusAmount } from './formulas';
import { nextRandom, rollPct } from './rng';
import type { Action, BattleEvent, BattleState, Combatant, ElementId, EventBody, Side, StatusChance, StatusId, Step } from './types';

export const other = (side: Side): Side => (side === 'player' ? 'enemy' : 'player');

const cloneFighter = (c: Combatant): Combatant => ({
  ...c, affinity: { ...c.affinity }, jutsu: [...c.jutsu], statuses: c.statuses.map((x) => ({ ...x })), cooldowns: { ...c.cooldowns },
});
const cloneState = (s: BattleState): BattleState => ({ ...s, player: cloneFighter(s.player), enemy: cloneFighter(s.enemy) });

export function createBattle(player: Combatant, enemy: Combatant, seed: number): BattleState {
  return cloneState({ phase: 'turnStart', turn: 0, active: 'player', rng: seed | 0, player, enemy });
}

/** Spec 11: the next opponent in a mission. HP, CP and cooldowns carry over, after a short rest. */
export function nextFight(prev: BattleState, enemy: Combatant): BattleState {
  const s = cloneState({ ...prev, phase: 'turnStart', enemy });
  const p = s.player;
  p.hp = Math.min(p.maxHp, p.hp + restAmount(p.maxHp));
  p.cp = Math.min(p.maxCp, p.cp + restAmount(p.maxCp));
  Object.assign(p, { gauge: 0, statuses: [], stunWard: false });
  return s;
}
const restAmount = (max: number) => Math.round((max * balance.missionRestPct) / 100);

/** Spec 3. Mutates the gauges and returns who acts. */
function advanceGauge(s: { player: Combatant; enemy: Combatant }): Side {
  const both = [s.player, s.enemy];
  const ticks = Math.max(0, Math.min(...both.map((c) => Math.ceil((balance.turnGauge - c.gauge) / c.agility))));
  for (const c of both) c.gauge += ticks * c.agility;
  const { player: p, enemy: e } = s;
  const enemyFirst = e.gauge > p.gauge || (e.gauge === p.gauge && e.agility > p.agility);
  const side: Side = enemyFirst ? 'enemy' : 'player';
  s[side].gauge -= balance.turnGauge;
  return side;
}

/** The next `count` turns after the current one. */
export function previewOrder(state: BattleState, count: number): Side[] {
  const sim = { player: { ...state.player }, enemy: { ...state.enemy } };
  return Array.from({ length: count }, () => advanceGauge(sim));
}

/** Why an action cannot be used right now, or null if it can. */
export function blockedReason(c: Combatant, action: Action): 'cooldown' | 'cp' | 'unknown' | null {
  if (action.type !== 'jutsu') return null;
  if (!c.jutsu.includes(action.jutsuId)) return 'unknown';
  if ((c.cooldowns[action.jutsuId] ?? 0) > 0) return 'cooldown';
  return c.cp < getJutsu(action.jutsuId).cp ? 'cp' : null;
}

function recorder(s: BattleState) {
  const events: BattleEvent[] = [];
  const emit = (e: EventBody) => events.push({ ...e, player: cloneFighter(s.player), enemy: cloneFighter(s.enemy) });
  return { events, emit };
}

function knockOut(s: BattleState, side: Side, emit: (e: EventBody) => void) {
  s.phase = side === 'enemy' ? 'won' : 'lost';
  emit({ type: 'ko', side });
}

/** Spec 4, steps 1 to 5. */
export function beginTurn(prev: BattleState): Step {
  if (prev.phase !== 'turnStart') throw new Error(`beginTurn called in phase ${prev.phase}`);
  const s = cloneState(prev);
  const { events, emit } = recorder(s);
  s.active = advanceGauge(s);
  s.turn += 1;
  const side = s.active;
  const c = s[side];
  for (const id of Object.keys(c.cooldowns)) c.cooldowns[id] = Math.max(0, c.cooldowns[id] - 1);
  emit({ type: 'turn', side });

  for (const id of ['burn', 'bleed', 'drain'] as StatusId[]) {
    const active = c.statuses.find((x) => x.id === id);
    if (!active) continue;
    const pool = getStatus(id).effect === 'cpLoss' ? 'cp' : 'hp';
    const amount = Math.min(active.amount, c[pool]);
    c[pool] -= amount;
    active.turns -= 1;
    if (active.turns <= 0) c.statuses = c.statuses.filter((x) => x !== active);
    emit({ type: 'tick', side, status: id, amount });
    if (c.hp <= 0) {
      knockOut(s, side, emit);
      return { state: s, events };
    }
    if (active.turns <= 0) emit({ type: 'expire', side, status: id });
  }

  if (c.statuses.some((x) => x.id === 'stun')) {
    c.statuses = c.statuses.filter((x) => x.id !== 'stun');
    c.stunWard = true;
    emit({ type: 'stunned', side });
    return { state: s, events };
  }
  s.phase = side === 'player' ? 'playerInput' : 'enemyInput';
  return { state: s, events };
}

/** Spec 5. */
function resolveHit(
  s: BattleState, from: Side, power: number, element: ElementId | null, status: StatusChance | null, isJutsu: boolean, emit: (e: EventBody) => void,
) {
  const attacker = s[from];
  const side = other(from);
  const target = s[side];
  if (rollPct(s, dodgeChance(attacker, target))) return emit({ type: 'dodge', side });
  const crit = rollPct(s, critChance(attacker));
  const { min, max } = balance.variance;
  const variance = min + (max - min) * nextRandom(s);
  const amount = damage(attacker, target, power, element, crit, variance, isJutsu);
  target.hp = Math.max(0, target.hp - amount);
  emit({ type: 'hit', side, amount, crit, matchup: matchup(element, target.element) });
  if (target.hp <= 0) return knockOut(s, side, emit);
  if (status && rollPct(s, status.chance)) applyStatus(target, status.id, amount, emit);
}

function applyStatus(target: Combatant, id: StatusId, hitDamage: number, emit: (e: EventBody) => void) {
  if (id === 'stun' && target.stunWard) return emit({ type: 'resist', side: target.side, status: id });
  const amount = statusAmount(id, target, hitDamage);
  const turns = getStatus(id).turns;
  const existing = target.statuses.find((x) => x.id === id);
  if (existing) {
    existing.turns = turns;
    existing.amount = Math.max(existing.amount, amount);
  } else target.statuses.push({ id, turns, amount });
  emit({ type: 'status', side: target.side, status: id });
}

/** Spec 4, steps 6 and 7. */
export function act(prev: BattleState, action: Action): Step {
  if (prev.phase !== 'playerInput' && prev.phase !== 'enemyInput') throw new Error(`act called in phase ${prev.phase}`);
  const reason = blockedReason(prev[prev.active], action);
  if (reason) throw new Error(`Action not allowed: ${reason}`);
  const s = cloneState(prev);
  const { events, emit } = recorder(s);
  const side = s.active;
  const c = s[side];
  s.phase = 'turnStart';
  c.stunWard = false;

  if (action.type === 'charge') {
    emit({ type: 'use', side, action });
    const amount = chargeAmount(c);
    c.cp += amount;
    c.statuses = c.statuses.filter((x) => x.id !== 'drain');
    emit({ type: 'charge', side, amount });
  } else if (action.type === 'jutsu') {
    const j = getJutsu(action.jutsuId);
    c.cp -= j.cp;
    c.cooldowns[j.id] = j.cooldown + 1; // reduced at the start of the user's next turn
    emit({ type: 'use', side, action });
    resolveHit(s, side, j.power, j.element, j.status, true, emit);
  } else {
    emit({ type: 'use', side, action });
    resolveHit(s, side, balance.basicAttackPower, null, c.weaponStatus, false, emit);
  }
  return { state: s, events };
}

/** Spec 7. Returns the advanced state too, because the choice uses the battle's generator. */
export function chooseEnemyAction(prev: BattleState): { state: BattleState; action: Action } {
  const s = { ...prev };
  const c = s[s.active];
  const ai = c.ai ?? { jutsuChance: 0, chargeChance: 0 };
  const usable = c.jutsu.filter((id) => !blockedReason(c, { type: 'jutsu', jutsuId: id }));
  if (usable.length && rollPct(s, ai.jutsuChance)) {
    const jutsuId = usable[Math.floor(nextRandom(s) * usable.length)];
    return { state: s, action: { type: 'jutsu', jutsuId } };
  }
  const broke = c.jutsu.length > 0 && c.cp < Math.min(...c.jutsu.map((id) => getJutsu(id).cp));
  if (broke && rollPct(s, ai.chargeChance)) return { state: s, action: { type: 'charge' } };
  return { state: s, action: { type: 'attack' } };
}
