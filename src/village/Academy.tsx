import { balance, getElement, getJutsu, getStatus, jutsuList } from '../game/data';
import { buy, buyBlocked, canStudy, equip, owns, unequipJutsu } from '../game/village';
import { Icon } from '../sprites/Icons';
import type { Save } from '../state/save';
import { Price } from '../ui/Price';

export function Academy({ save, onChange }: { save: Save; onChange: (next: Save) => void }) {
  const el = getElement(save.element);
  const max = balance.maxEquippedJutsu;
  const full = save.equippedJutsu.length >= max;
  const icon = (id: string) => {
    const e = getJutsu(id).element;
    return <Icon id={e ?? 'body'} color={e ? getElement(e).color : '#f2c9a1'} />;
  };
  const group = (title: string, element: Save['element'] | null) => (
    <section>
      <h3>{title}</h3>
      <ul className="goods">
        {jutsuList.filter((j) => canStudy(save, j) && j.element === element).sort((a, b) => a.levelReq - b.levelReq).map((j) => {
          const on = save.equippedJutsu.includes(j.id);
          return (
            <li key={j.id} className={on ? 'good on' : 'good'}>
              <div className="try">
                {icon(j.id)}
                <span>
                  <strong>{j.name}</strong>
                  <small>Power {j.power}, {j.cp} CP, {j.cooldown}-turn cooldown{j.status ? `, ${j.status.chance}% ${getStatus(j.status.id).name}` : ''}</small>
                  <em>{j.description}</em>
                </span>
              </div>
              {on ? <button type="button" className="go plain" disabled={save.equippedJutsu.length <= 1} onClick={() => onChange(unequipJutsu(save, j.id))}>Put away</button>
                : owns(save, 'jutsu', j.id) ? <button type="button" className="go" disabled={full} onClick={() => onChange(equip(save, 'jutsu', j.id))}>{full ? 'Slots full' : 'Equip'}</button>
                : <Price save={save} item={j} verb="Learn" blocked={buyBlocked(save, 'jutsu', j.id)} onBuy={() => onChange(buy(save, 'jutsu', j.id))} />}
            </li>
          );
        })}
      </ul>
    </section>
  );
  return (
    <div className="page academy">
      <h2>Academy</h2>
      <ol className="slots" aria-label="Equipped jutsu">
        {Array.from({ length: max }, (_, i) => save.equippedJutsu[i]).map((id, i) => (
          <li key={i} className={id ? '' : 'empty'}>{id ? <>{icon(id)}<span>{getJutsu(id).name}</span></> : <span>Empty slot</span>}</li>
        ))}
      </ol>
      <div className="split even">{group(`${el.name} jutsu`, save.element)}{group('Body techniques', null)}</div>
      <p className="hint">Body techniques have no element, so no opponent resists them. Genin study one element; a second comes with the Chunin Exam.</p>
    </div>
  );
}
