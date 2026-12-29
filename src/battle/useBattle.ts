import { useCallback, useEffect, useRef, useState } from 'react';
import { getEnemy, getJutsu } from '../game/data';
import { act, beginTurn, chooseEnemyAction, createBattle, other, previewOrder } from '../game/engine';
import { enemyCombatant, playerCombatant } from '../game/formulas';
import type { Action, BattleEvent, BattleState, Combatant, ElementId, Side } from '../game/types';
import type { Pose } from '../sprites/Fighter';
import type { Save } from '../state/save';
import { describe, type Line } from './describe';

export interface View {
  player: Combatant; enemy: Combatant;
  poses: Record<Side, Pose>;
  shot: { from: Side; element: ElementId } | null;
  caption: Line | null;
  log: (Line & { id: number })[];
  order: Side[];
  /** The rules' phase, held back until its animations have finished. */
  phase: BattleState['phase'];
}

const IDLE: View['poses'] = { player: 'idle', enemy: 'idle' };
const start = (save: Save) =>
  createBattle(playerCombatant(save), enemyCombatant(getEnemy(save.sandbox.enemyId), save.level), Math.floor(Math.random() * 2 ** 31));

const viewOf = (s: BattleState): View => ({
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

/** Drives the state machine in spec 9 and plays back its events. */
export function useBattle(save: Save, onEnd: (won: boolean) => void) {
  const [round, setRound] = useState(0);
  const [first] = useState(() => start(save));
  const [view, setView] = useState<View>(() => viewOf(first));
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
      let s = start(saveRef.current);
      setView(viewOf(s));
      await wait(500);
      while (live && s.phase !== 'won' && s.phase !== 'lost') {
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
  }, [round]);

  const choose = useCallback((action: Action) => {
    const reply = answer.current;
    answer.current = null; // a double tap must not queue a second action
    reply?.(action);
  }, []);
  const restart = useCallback(() => setRound((n) => n + 1), []);
  return { view, choose, restart };
}
