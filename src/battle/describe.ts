import { balance, getJutsu, getStatus } from '../game/data';
import type { BattleEvent } from '../game/types';

export interface Line { text: string; tone: 'player' | 'enemy' | 'plain' }

/** One battle log line for an event, or null if it needs none. */
export function describe(e: BattleEvent): Line | null {
  const who = e[e.side].name;
  const by = (text: string): Line => ({ text, tone: e.side });
  switch (e.type) {
    case 'turn': return null;
    case 'use':
      if (e.action.type === 'jutsu') return by(`${who} casts ${getJutsu(e.action.jutsuId).name}.`);
      return by(e.action.type === 'charge' ? `${who} gathers chakra.` : `${who} attacks.`);
    case 'charge': return by(`${who} recovers ${e.amount} CP.`);
    case 'dodge': return by(`${who} dodges!`);
    case 'hit': {
      const effect = e.matchup === balance.matchup.strong ? ' Strong element!' : e.matchup === balance.matchup.weak ? ' Weak element.' : '';
      return { text: `${e.crit ? 'Critical! ' : ''}${who} takes ${e.amount} damage.${effect}`, tone: 'plain' };
    }
    case 'status': return { text: `${who} is hit by ${getStatus(e.status).name}.`, tone: 'plain' };
    case 'resist': return { text: `${who} resists ${getStatus(e.status).name}.`, tone: 'plain' };
    case 'tick': return { text: `${getStatus(e.status).name}: ${who} loses ${e.amount} ${getStatus(e.status).effect === 'cpLoss' ? 'CP' : 'HP'}.`, tone: 'plain' };
    case 'expire': return { text: `${getStatus(e.status).name} wears off ${who}.`, tone: 'plain' };
    case 'stunned': return { text: `${who} is stunned and loses the turn.`, tone: 'plain' };
    case 'ko': return { text: `${who} is knocked out.`, tone: 'plain' };
  }
}
