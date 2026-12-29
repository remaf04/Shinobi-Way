import { useCallback, useEffect, useRef, useState } from 'react';
import { getEnemy, getJutsu } from '../game/data';
import { act, beginTurn, chooseEnemyAction, createBattle, nextFight, other, previewOrder } from '../game/engine';
import { enemyCombatant, playerCombatant } from '../game/formulas';
import type { Action, BattleEvent, BattleState, Combatant, ElementId, Fight, Side } from '../game/types';
import type { Pose } from '../sprites/Fighter';
import type { Save } from '../state/save';
import { describe, type Line } from './describe';

export interface View {
  player: Combatant; enemy: Combatant;
  poses: Record<Side, Pose>;
  shot: { from: Side; element: ElementId | null } | null;
  /** Which of the mission's fights this is, from 0. */
  fight: number;
  caption: Line | null;
  log: (Line & { id: number })[];
  order: Side[];
  /** The rules' phase, held back until its animations have finished. */
  phase: BattleState['phase'];
}

const IDLE: View['poses'] = { player: 'idle', enemy: 'idle' };
const foe = (f: Fight) => enemyCombatant(getEnemy(f.id), f.level);
const start = (save: Save, fights: Fight[]) =>
  createBattle(playerCombatant(save), foe(fights[0]), Math.floor(Math.random() * 2 ** 31));

const viewOf = (s: BattleState, fight: number): View => ({
  fight,
  player: s.player, enemy: s.enemy, poses: IDLE, shot: null, caption: null, log: [], order: previewOrder(s, 6), phase: s.phase,
});

/** What each event looks like: poses, how long it holds (ms), and any projectile. */
function staging(e: BattleEvent): { poses: View['poses']; ms: number; shot?: View['shot'] } {
  const pose = (side: Side, p: Pose): View['poses'] => ({ ...IDLE, [side]: p });
  switch (e.type) {
    case 'turn': return { poses: IDLE, ms: 150 };
    case 'use':
      if (e.action.type === 'attack') return { poses: pose(e.side, 'attack'), ms: 340 };
      if (e.action.type === 'charge') return { poses: pose(e.side, 'charge'), ms: 700 };
      return { poses: pose(e.side, 'cast'), ms: 900, shot: { from: e.side, element: getJutsu(e.action.jutsuId).element } };
    case 'charge': return { poses: pose(e.side, 'charge'), ms: 500 };
    case 'hit': return { poses: pose(e.side, 'hurt'), ms: 750 };
    case 'dodge': return { poses: pose(e.side, 'dodge'), ms: 750 };
    case 'tick': return { poses: pose(e.side, 'hurt'), ms: 750 };
    case 'stunned': return { poses: pose(e.side, 'stunned'), ms: 1000 };
    case 'ko': return { poses: { ...pose(e.side, 'ko'), [other(e.side)]: 'win' }, ms: 700 };
    default: return { poses: IDLE, ms: 600 };
  }
}

/**
 * Drives the state machine in spec 9 and plays back its events.
 * The ninja and the fights are read once, on mount. Remount to start again.
 */
export function useBattle(save: Save, fights: Fight[], onEnd: (won: boolean) => void) {
  const [first] = useState(() => start(save, fights));
  const [view, setView] = useState<View>(() => viewOf(first, 0));
  const fightsRef = useRef(fights);
  const saveRef = useRef(save);
  saveRef.current = save;
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const answer = useRef<((a: Action) => void) | null>(null);

  useEffect(() => {
    let live = true;
    let lineId = 0;
    let timer = 0;
    const wait = (ms: number) => new Promise<void>((done) => { timer = window.setTimeout(done, ms / saveRef.current.sandbox.speed); });

    async function play(events: BattleEvent[]) {
      for (const e of events) {
        if (!live) return;
        const { poses, ms, shot = null } = staging(e);
        const text = describe(e);
        setView((v) => ({
          ...v, player: e.player, enemy: e.enemy, poses, shot,
          caption: text ?? v.caption,
          log: text ? [...v.log, { ...text, id: lineId++ }] : v.log,
        }));
        await wait(ms);
      }
    }

    async function run() {
      let s = first;
      let fight = 0;
      setView(viewOf(s, fight));
      await wait(500);
      while (live && s.phase !== 'lost') {
        if (s.phase === 'won') {
          const next = fightsRef.current[fight + 1];
          if (!next) break;
          await wait(900);
          if (!live) return;
          s = nextFight(s, foe(next));
          fight += 1;
          const line: Line = { text: `${s.player.name} catches a breath. ${s.enemy.name} steps in.`, tone: 'plain' };
          setView((v) => ({ ...viewOf(s, fight), caption: line, log: [...v.log, { ...line, id: lineId++ }] }));
          await wait(1500);
          continue;
        }
        const opened = beginTurn(s);
        s = opened.state;
        setView((v) => ({ ...v, phase: 'turnStart', order: [s.active, ...previewOrder(s, 5)] }));
        await play(opened.events);
        if (!live) return;
        let action: Action;
        if (s.phase === 'playerInput') {
          setView((v) => ({ ...v, phase: 'playerInput', poses: IDLE, caption: null }));
          action = await new Promise<Action>((done) => { answer.current = done; });
          if (!live) return;
          setView((v) => ({ ...v, phase: 'turnStart' }));
        } else if (s.phase === 'enemyInput') {
          setView((v) => ({ ...v, phase: 'enemyInput', poses: IDLE, caption: null }));
          await wait(450);
          const pick = chooseEnemyAction(s);
          s = pick.state;
          action = pick.action;
        } else continue;
        const done = act(s, action);
        s = done.state;
        await play(done.events);
      }
      if (!live) return;
      setView((v) => ({ ...v, phase: s.phase }));
      endRef.current(s.phase === 'won'); // once per battle, so the reward is paid once
    }
    void run();
    return () => {
      live = false;
      answer.current = null;
      window.clearTimeout(timer);
    };
  }, [first]);

  const choose = useCallback((action: Action) => {
    const reply = answer.current;
    answer.current = null; // a double tap must not queue a second action
    reply?.(action);
  }, []);
  return { view, choose };
}
