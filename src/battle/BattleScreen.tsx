import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { balance, getElement, getEnemy, getJutsu, getStatus } from '../game/data';
import { blockedReason } from '../game/engine';
import { chargeAmount } from '../game/formulas';
import type { Action, Combatant, Fight, Side, SpriteLook } from '../game/types';
import { Fighter, type Pose } from '../sprites/Fighter';
import { Icon, type IconId } from '../sprites/Icons';
import type { Save } from '../state/save';
import { playerLook } from '../ui/look';
import { Backdrop } from './Backdrop';
import { useBattle } from './useBattle';

const css = (vars: Record<string, string | number>) => vars as CSSProperties;

export function Bar({ kind, value, max }: { kind: 'hp' | 'cp'; value: number; max: number }) {
  return (
    <div className={`bar ${kind}`} role="meter" aria-label={kind.toUpperCase()} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <i style={{ width: `${(100 * value) / max}%` }} />
      <b>{kind.toUpperCase()}</b>
      <span>{value} / {max}</span>
    </div>
  );
}

function Plate({ c }: { c: Combatant }) {
  return (
    <section className={`plate ${c.side}`} aria-label={c.name}>
      <h2><Icon id={c.element} color={getElement(c.element).color} /><span>{c.name}</span><small>Lv {c.level}</small></h2>
      <Bar kind="hp" value={c.hp} max={c.maxHp} />
      <Bar kind="cp" value={c.cp} max={c.maxCp} />
      <ul className="statuses">
        {c.statuses.map((s) => {
          const def = getStatus(s.id);
          return <li key={s.id} style={{ background: def.color }} title={def.description}>{def.name} {s.turns}</li>;
        })}
      </ul>
    </section>
  );
}

const Stand = ({ side, look, pose, name }: { side: Side; look: SpriteLook; pose: Pose; name: string }) => (
  <div className={`stand ${side}`} style={css({ '--scale': look.scale })}><Fighter look={look} pose={pose} label={name} /></div>
);

const REASONS = { cooldown: 'Ready next turn', cp: 'Not enough CP', unknown: 'Not learned' };

interface Choice { key: string; action: Action; icon: IconId; color: string; name: string; detail: string; note: string; off: boolean }

function choices(player: Combatant): Choice[] {
  const gain = chargeAmount(player);
  const jutsu = player.jutsu.map((id, i): Choice => {
    const j = getJutsu(id);
    const action: Action = { type: 'jutsu', jutsuId: id };
    const blocked = blockedReason(player, action);
    const turns = player.cooldowns[id] ?? 0;
    return {
      key: String(i + 2), action, icon: j.element ?? 'body', color: j.element ? getElement(j.element).color : '#f2c9a1', name: j.name,
      detail: `Power ${j.power}${j.status ? `, ${j.status.chance}% ${getStatus(j.status.id).name}` : ''}`,
      note: blocked === 'cooldown' && turns > 1 ? `Ready in ${turns} turns` : blocked ? REASONS[blocked] : `${j.cp} CP`, off: blocked !== null,
    };
  });
  return [
    { key: '1', action: { type: 'attack' }, icon: 'attack', color: '#dfe8ea', name: 'Attack', detail: `Power ${balance.basicAttackPower}`, note: 'Free', off: false },
    ...jutsu,
    { key: 'c', action: { type: 'charge' }, icon: 'charge', color: '#ffd23f', name: 'Charge Chakra', detail: `Restore ${balance.chargePctOfMaxCp}% of CP`, note: gain > 0 ? `+${gain} CP` : 'CP is full', off: false },
  ];
}

export function BattleScreen({ save, title, fights, covered, onSpeed, onEnd, onLeave }: {
  save: Save; title: string; fights: Fight[];
  /** True while a window is open on top, so number keys do nothing. */
  covered: boolean;
  onSpeed: () => void; onEnd: (won: boolean) => void; onLeave: () => void;
}) {
  const { view, choose } = useBattle(save, fights, onEnd);
  const [look] = useState(() => playerLook(save));
  const log = useRef<HTMLOListElement>(null);
  const { player, enemy, phase } = view;
  const myTurn = phase === 'playerInput';
  const over = phase === 'lost' || (phase === 'won' && view.fight === fights.length - 1);
  const buttons = choices(player);
  const fast = save.sandbox.speed === 2;

  const press = (key: string) => {
    const b = buttons.find((x) => x.key === key.toLowerCase());
    if (myTurn && b && !b.off) choose(b.action);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !covered) press(e.key);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [view.log.length]);

  const shot = view.shot && (view.shot.element ? getElement(view.shot.element) : { color: '#8a6a5a', light: '#fff6e2' });
  return (
    <main className="battle" style={css({ '--speed': save.sandbox.speed })}>
      <header>
        <h1>{title}{fights.length > 1 && <small>Fight {view.fight + 1} of {fights.length}</small>}</h1>
        <button type="button" aria-pressed={fast} onClick={onSpeed}>Fast {fast ? 'on' : 'off'}</button>
        <button type="button" onClick={onLeave}>Leave</button>
      </header>

      <div className="stage"><div className="field">
        <Backdrop />
        <div className="hud">
          <Plate c={player} />
          <Plate c={enemy} />
          {!over && <ol className="order" aria-label="Turn order">
            {view.order.map((s, i) => <li key={i} className={s}>{i === 0 && phase !== 'turnStart' ? 'Now: ' : ''}{s === 'player' ? 'You' : 'Foe'}</li>)}
          </ol>}
        </div>
        <Stand side="player" look={look} pose={view.poses.player} name={player.name} />
        <Stand key={view.fight} side="enemy" look={getEnemy(fights[view.fight].id).sprite} pose={view.poses.enemy} name={enemy.name} />
        {view.shot && shot && <div className={`shot ${view.shot.from}`} style={css({ '--c': shot.color, '--l': shot.light })}><Icon id={view.shot.element ?? 'body'} color="#fff" /></div>}
        {view.caption && !over && <p className={`caption ${view.caption.tone}`}>{view.caption.text}</p>}
      </div></div>

      <div className="deck">
        <div className={buttons.length > 3 ? 'actions many' : 'actions'} role="group" aria-label="Actions">
          {buttons.map((b) => (
            <button type="button" key={b.key} className="action" disabled={!myTurn || b.off} onClick={() => press(b.key)} aria-keyshortcuts={b.key}>
              <Icon id={b.icon} color={b.color} />
              <span className="name">{b.name}</span>
              <span className="detail">{b.detail}</span>
              <span className="note">{b.note}</span>
              <kbd>{b.key.toUpperCase()}</kbd>
            </button>
          ))}
        </div>
        <ol className="log" ref={log} aria-live="polite" aria-label="Battle log" tabIndex={0}>
          {view.log.length === 0 && <li>The battle begins.</li>}
          {view.log.map((l) => <li key={l.id} className={l.tone}>{l.text}</li>)}
        </ol>
      </div>
    </main>
  );
}
