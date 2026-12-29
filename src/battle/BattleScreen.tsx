import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { balance, elements, enemies, getElement, getEnemy, getJutsu, getOutfit, getStatus, getWeapon } from '../game/data';
import { blockedReason } from '../game/engine';
import { chargeAmount, enemyLevel, enemyReward } from '../game/formulas';
import type { Action, Combatant, ElementId, Side, SpriteLook } from '../game/types';
import { Fighter, type Pose } from '../sprites/Fighter';
import { Icon } from '../sprites/Icons';
import { loadSave, withElement, writeSave, type Save } from '../state/save';
import { gainReward } from '../game/progression';
import { ResultModal, type Result } from '../ui/ResultModal';
import { TrainingModal } from '../ui/TrainingModal';
import { Backdrop } from './Backdrop';
import { useBattle } from './useBattle';

const css = (vars: Record<string, string | number>) => vars as CSSProperties;

function Bar({ kind, value, max }: { kind: 'hp' | 'cp'; value: number; max: number }) {
  return (
    <div className={`bar ${kind}`} role="meter" aria-label={kind.toUpperCase()} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <i style={{ width: `${(100 * value) / max}%` }} />
      <b>{kind.toUpperCase()}</b>
      <span>{value} / {max}</span>
    </div>
  );
}

function Plate({ c }: { c: Combatant }) {
  const el = getElement(c.element);
  return (
    <section className={`plate ${c.side}`} aria-label={c.name}>
      <h2><Icon id={c.element} color={el.color} /><span>{c.name}</span><small>Lv {c.level}</small></h2>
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

const REASONS = { cooldown: 'On cooldown', cp: 'Not enough CP', unknown: 'Not learned' };

export function BattleScreen() {
  const [save, setSave] = useState<Save>(loadSave);
  const [result, setResult] = useState<Result | null>(null);
  const [training, setTraining] = useState(false);
  const { view, choose, restart } = useBattle(save, (won) => {
    const e = getEnemy(save.sandbox.enemyId);
    const reward = won ? enemyReward(e, save.level) : { xp: 0, gold: 0 };
    const after = won ? gainReward(save, reward) : save;
    if (won) keep(after);
    setTraining(false);
    setResult({ won, foe: e, reward, before: save, after });
  });
  const log = useRef<HTMLOListElement>(null);

  const keep = (next: Save) => {
    setSave(next);
    writeSave(next);
  };
  const again = () => {
    setResult(null);
    restart();
  };
  const update = (next: Save, restartToo: boolean) => {
    keep(next);
    if (restartToo) again();
  };

  const { player, enemy, phase } = view;
  const foe = getEnemy(save.sandbox.enemyId);
  const jutsu = getJutsu(player.jutsu[0]);
  const el = getElement(jutsu.element);
  const myTurn = phase === 'playerInput';
  const over = phase === 'won' || phase === 'lost';
  const cast: Action = { type: 'jutsu', jutsuId: jutsu.id };
  const blocked = blockedReason(player, cast);
  const gain = chargeAmount(player);
  const look: SpriteLook = { ...getOutfit(save.outfit).sprite, ...save.look, face: 'plain', weapon: getWeapon(save.weapon).sprite, scale: 1 };

  const buttons: { key: string; action: Action; icon: 'attack' | 'charge' | ElementId; color: string; name: string; detail: string; note: string; off: boolean }[] = [
    { key: '1', action: { type: 'attack' }, icon: 'attack', color: '#dfe8ea', name: 'Attack', detail: `Power ${balance.basicAttackPower}`, note: 'Free', off: false },
    {
      key: '2', action: cast, icon: jutsu.element, color: el.color, name: jutsu.name,
      detail: `Power ${jutsu.power}${jutsu.status ? `, ${jutsu.status.chance}% ${getStatus(jutsu.status.id).name}` : ''}`,
      note: blocked ? REASONS[blocked] : `${jutsu.cp} CP`, off: blocked !== null,
    },
    { key: '3', action: { type: 'charge' }, icon: 'charge', color: '#ffd23f', name: 'Charge Chakra', detail: `Restore ${balance.chargePctOfMaxCp}% of CP`, note: gain > 0 ? `+${gain} CP` : 'CP is full', off: false },
  ];

  const press = (key: string) => {
    const b = buttons.find((x) => x.key === key);
    if (myTurn && b && !b.off) choose(b.action);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || result || training || e.target instanceof HTMLSelectElement) return;
      press(e.key);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [view.log.length]);

  const speed = save.sandbox.speed;
  return (
    <main style={css({ '--speed': speed })}>
      <header>
        <h1>Shinobi Way</h1>
        <label>Your element
          <select id="element" value={save.element} onChange={(e) => update(withElement(save, e.target.value as ElementId), true)}>
            {elements.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </label>
        <label>Opponent
          <select id="opponent" value={save.sandbox.enemyId} onChange={(e) => update({ ...save, sandbox: { ...save.sandbox, enemyId: e.target.value } }, true)}>
            {enemies.map((x) => <option key={x.id} value={x.id}>{x.name}, Lv {enemyLevel(x, save.level)} {getElement(x.element).name}{x.boss ? ' (boss)' : ''}</option>)}
          </select>
        </label>
        <button type="button" className={save.statPoints ? 'train ready' : 'train'} onClick={() => setTraining(true)}>Training{save.statPoints ? ` (${save.statPoints})` : ''}</button>
        <button type="button" aria-pressed={speed === 2} onClick={() => update({ ...save, sandbox: { ...save.sandbox, speed: speed === 1 ? 2 : 1 } }, false)}>Fast {speed === 2 ? 'on' : 'off'}</button>
        <button type="button" onClick={again}>Restart</button>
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
        <Stand side="enemy" look={foe.sprite} pose={view.poses.enemy} name={enemy.name} />
        {view.shot && <div className={`shot ${view.shot.from}`} style={css({ '--c': getElement(view.shot.element).color, '--l': getElement(view.shot.element).light })}><Icon id={view.shot.element} color="#fff" /></div>}
        {view.caption && !over && <p className={`caption ${view.caption.tone}`}>{view.caption.text}</p>}
        {over && (
          <div className={`result ${phase}`}>
            <strong>{phase === 'won' ? 'Victory' : 'Defeat'}</strong>
            <button type="button" onClick={again}>Fight again</button>
          </div>
        )}
      </div></div>

      <div className="deck">
        <div className="actions" role="group" aria-label="Actions">
          {buttons.map((b) => (
            <button type="button" key={b.key} className="action" disabled={!myTurn || b.off} onClick={() => press(b.key)} aria-keyshortcuts={b.key}>
              <Icon id={b.icon} color={b.color} />
              <span className="name">{b.name}</span>
              <span className="detail">{b.detail}</span>
              <span className="note">{b.note}</span>
              <kbd>{b.key}</kbd>
            </button>
          ))}
        </div>
        <ol className="log" ref={log} aria-live="polite" aria-label="Battle log" tabIndex={0}>
          {view.log.length === 0 && <li>The battle begins.</li>}
          {view.log.map((l) => <li key={l.id} className={l.tone}>{l.text}</li>)}
        </ol>
      </div>

      {result && <ResultModal result={result} save={save} onChange={keep} onAgain={again} onClose={() => setResult(null)} />}
      {training && !result && (
        <TrainingModal save={save} inBattle={!over} onChange={keep} onClose={() => setTraining(false)}
          onStartOver={(fresh) => { setTraining(false); update(fresh, true); }} />
      )}
    </main>
  );
}
