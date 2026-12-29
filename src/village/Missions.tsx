import { elements, getElement, getEnemy, missions } from '../game/data';
import type { Mission } from '../game/types';
import { missionReward } from '../game/village';
import { Fighter } from '../sprites/Fighter';
import { Icon } from '../sprites/Icons';
import type { Save } from '../state/save';

function Card({ m, save, onStart }: { m: Mission; save: Save; onStart: (m: Mission) => void }) {
  const locked = save.level < m.levelReq;
  const wins = save.missionWins[m.id] ?? 0;
  const pay = missionReward(m);
  const strong = elements.find((e) => e.id === save.element)!.beats;
  return (
    <li className={locked ? 'card locked' : 'card'}>
      <div className="foes">{m.enemies.map((f, i) => <Fighter key={i} look={{ ...getEnemy(f.id).sprite, scale: 1 }} pose="idle" label={getEnemy(f.id).name} />)}</div>
      <div className="info">
        <h3>{m.name}</h3>
        <p>{m.description}</p>
        <ul className="versus">{m.enemies.map((f, i) => {
          const e = getEnemy(f.id);
          return <li key={i}><Icon id={e.element} color={getElement(e.element).color} />{e.name}, Lv {f.level}{e.boss ? ', boss' : ''}{e.element === strong ? ' (you are strong here)' : ''}</li>;
        })}</ul>
      </div>
      <div className="side">
        <p className="pay"><b>{pay.xp} XP</b><b><Icon id="gold" color="#ffd23f" />{pay.gold}</b></p>
        {locked
          ? <p className="need"><Icon id="lock" color="#cfc4cc" />Level {m.levelReq}</p>
          : <button type="button" className="go" onClick={() => onStart(m)}>{wins ? 'Fight again' : 'Accept'}</button>}
        {wins > 0 && <small>Won {wins} {wins === 1 ? 'time' : 'times'}</small>}
      </div>
    </li>
  );
}

export function Missions({ save, onStart }: { save: Save; onStart: (m: Mission) => void }) {
  const open = missions.filter((m) => m.levelReq <= save.level).reverse(); // newest work first
  const later = missions.filter((m) => m.levelReq > save.level);
  return (
    <div className="page">
      <h2>Mission Board</h2>
      <ul className="cards">{open.map((m) => <Card key={m.id} m={m} save={save} onStart={onStart} />)}</ul>
      {later.length > 0 && <><h2 className="sub">Later missions</h2><ul className="cards">{later.map((m) => <Card key={m.id} m={m} save={save} onStart={onStart} />)}</ul></>}
    </div>
  );
}
