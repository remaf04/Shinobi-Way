import { balance, elements } from '../game/data';
import { playerCombatant } from '../game/formulas';
import { spendPoint, xpToNext } from '../game/progression';
import type { Combatant, ElementId } from '../game/types';
import { Icon } from '../sprites/Icons';
import type { Save } from '../state/save';

export function XpBar({ save }: { save: Save }) {
  const capped = save.level >= balance.maxLevel;
  const need = xpToNext(save.level);
  return (
    <div className="bar xp" role="meter" aria-label="XP" aria-valuemin={0} aria-valuemax={capped ? 1 : need} aria-valuenow={capped ? 1 : save.xp}>
      <i style={{ width: `${capped ? 100 : (100 * save.xp) / need}%` }} />
      <b>Level {save.level}</b>
      <span>{capped ? 'Highest level' : `${save.xp} / ${need} XP`}</span>
    </div>
  );
}

const per = balance.perAffinity;
const EFFECTS: Record<ElementId, string> = {
  fire: `+${per.fire.damagePct}% damage`,
  wind: `+${per.wind.dodge}% dodge, +1 Agility per ${1 / per.wind.agility} points`,
  lightning: `+${per.lightning.crit}% crit chance, +${per.lightning.critDamagePct}% crit damage`,
  earth: `+${per.earth.hpPct}% max HP`,
  water: `+${per.water.cp} max CP, +${per.water.jutsuPct}% jutsu damage`,
};

export function AffinityList({ save, onChange }: { save: Save; onChange: (next: Save) => void }) {
  return (
    <section>
      <h3>Affinities <span className={save.statPoints ? 'points' : 'points none'}>{save.statPoints} {save.statPoints === 1 ? 'point' : 'points'} to spend</span></h3>
      <ul className="affinities">
        {elements.map((e) => (
          <li key={e.id}>
            <Icon id={e.id} color={e.color} />
            <div><strong>{e.name}{e.id === save.element ? ' (yours)' : ''}</strong><small>{EFFECTS[e.id]}</small></div>
            <output aria-label={`${e.name} points`}>{save.affinity[e.id]}</output>
            <button type="button" disabled={!save.statPoints} onClick={() => onChange(spendPoint(save, e.id))} aria-label={`Add a point to ${e.name}`}>+</button>
          </li>
        ))}
      </ul>
      <p className="hint">Each point also adds {balance.affinityJutsuPct}% damage to jutsu of that element.</p>
    </section>
  );
}

const ROWS: [string, (c: Combatant) => string][] = [
  ['Max HP', (c) => `${c.maxHp}`],
  ['Max CP', (c) => `${c.maxCp}`],
  ['Attack', (c) => `${c.attack}`],
  ['Defense', (c) => `${c.defense}`],
  ['Agility', (c) => `${c.agility}`],
  ['Crit chance', (c) => `${c.crit}%`],
  ['Dodge', (c) => `${c.dodge}%`],
];

/** Current stats, or only what changed when given an earlier save. */
export function StatList({ save, before }: { save: Save; before?: Save }) {
  const now = playerCombatant(save);
  const old = before && playerCombatant(before);
  return (
    <dl className="stats">
      {ROWS.filter(([, f]) => !old || f(old) !== f(now)).map(([name, f]) => (
        <div key={name}><dt>{name}</dt><dd>{old && <><s>{f(old)}</s> </>}{f(now)}</dd></div>
      ))}
    </dl>
  );
}
