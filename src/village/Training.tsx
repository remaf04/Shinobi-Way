import { useState } from 'react';
import { enemies, getElement } from '../game/data';
import { enemyLevel } from '../game/formulas';
import { refundPoints, spentPoints } from '../game/progression';
import type { Save } from '../state/save';
import { AffinityList, StatList, XpBar } from '../ui/Progress';

export function Training({ save, onChange, onSpar, onStartOver }: {
  save: Save; onChange: (next: Save) => void; onSpar: (enemyId: string) => void; onStartOver: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const foe = save.sandbox.enemyId;
  return (
    <div className="page training">
      <h2>Training Yard</h2>
      <div className="split even">
        <div className="panel">
          <XpBar save={save} />
          <AffinityList save={save} onChange={onChange} />
          <button type="button" className="go plain" disabled={spentPoints(save.affinity) === 0} onClick={() => onChange(refundPoints(save))}>Refund points</button>
        </div>
        <div className="panel">
          <section><h3>Stats</h3><StatList save={save} /></section>
          <section>
            <h3>Spar</h3>
            <p>Test your build against anyone. It pays nothing and costs nothing.</p>
            <div className="spar">
              <select id="opponent" aria-label="Opponent" value={foe} onChange={(e) => onChange({ ...save, sandbox: { ...save.sandbox, enemyId: e.target.value } })}>
                {enemies.map((x) => <option key={x.id} value={x.id}>{x.name}, Lv {enemyLevel(x, save.level)} {getElement(x.element).name}{x.boss ? ' (boss)' : ''}</option>)}
              </select>
              <button type="button" className="go" onClick={() => onSpar(foe)}>Spar</button>
            </div>
          </section>
          <section className="over">
            {confirming
              ? <><p>Erase {save.name}, with all levels, gold and gear?</p><button type="button" className="go danger" onClick={onStartOver}>Erase</button> <button type="button" className="go plain" onClick={() => setConfirming(false)}>Keep</button></>
              : <button type="button" className="go plain" onClick={() => setConfirming(true)}>Start over with a new ninja</button>}
          </section>
        </div>
      </div>
    </div>
  );
}
