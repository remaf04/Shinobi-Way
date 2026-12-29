import { useState } from 'react';
import { Backdrop } from '../battle/Backdrop';
import { getStatus, outfits, weapons } from '../game/data';
import type { Outfit, Weapon } from '../game/types';
import { buy, buyBlocked, equip, owns } from '../game/village';
import { Fighter, OutfitIcon, WeaponIcon } from '../sprites/Fighter';
import type { Save } from '../state/save';
import { playerLook } from '../ui/look';
import { StatList } from '../ui/Progress';
import { Price } from '../ui/Price';

const signed = (n: number, label: string) => (n ? [`${n > 0 ? '+' : ''}${n} ${label}`] : []);
const weaponStats = (w: Weapon) => [
  ...signed(w.attack, 'Attack'), ...signed(w.agility, 'Agility'), ...signed(w.crit, '% crit').map((s) => s.replace(' %', '%')),
  ...(w.status ? [`${w.status.chance}% ${getStatus(w.status.id).name} on Attack`] : []),
];
const outfitStats = (o: Outfit) => [
  ...signed(o.defense, 'Defense'), ...signed(o.hp, 'HP'), ...signed(o.cp, 'CP'), ...signed(o.agility, 'Agility'), ...signed(o.dodge, '% dodge').map((s) => s.replace(' %', '%')),
];

export function Shop({ save, onChange }: { save: Save; onChange: (next: Save) => void }) {
  const [kind, setKind] = useState<'weapon' | 'outfit'>('weapon');
  const [trying, setTrying] = useState<string | null>(null);
  const list: (Weapon | Outfit)[] = kind === 'weapon' ? weapons : outfits;
  const tried = trying ?? save[kind];
  const preview: Save = { ...save, [kind]: tried };
  return (
    <div className="page shop">
      <h2>Shop</h2>
      <div className="split">
        <aside>
          <div className="mirror"><Backdrop /><Fighter look={playerLook(preview)} pose="idle" label={`${save.name} trying on gear`} /></div>
          <h3>{list.find((x) => x.id === tried)!.name}{tried === save[kind] ? '' : ', compared'}</h3>
          {tried === save[kind] ? <p className="hint">Equipped. Select an item to try it on.</p> : <StatList save={preview} before={save} />}
        </aside>
        <div>
          <div className="tabs" role="group" aria-label="Goods">
            {(['weapon', 'outfit'] as const).map((k) => <button type="button" key={k} aria-pressed={kind === k} onClick={() => { setKind(k); setTrying(null); }}>{k === 'weapon' ? 'Weapons' : 'Outfits'}</button>)}
          </div>
          <ul className="goods">
            {list.map((x) => (
              <li key={x.id} className={tried === x.id ? 'good on' : 'good'}>
                <button type="button" className="try" aria-pressed={tried === x.id} aria-label={`Try ${x.name}`} onClick={() => setTrying(x.id)}>
                  {'attack' in x ? <WeaponIcon sprite={x.sprite} /> : <OutfitIcon sprite={x.sprite} />}
                  <span><strong>{x.name}</strong><small>{('attack' in x ? weaponStats(x) : outfitStats(x)).join(', ')}</small></span>
                </button>
                {save[kind] === x.id ? <span className="worn">Equipped</span>
                  : owns(save, kind, x.id) ? <button type="button" className="go" onClick={() => { onChange(equip(save, kind, x.id)); setTrying(null); }}>Equip</button>
                  : <Price save={save} item={x} blocked={buyBlocked(save, kind, x.id)} onBuy={() => { onChange(buy(save, kind, x.id)); setTrying(null); }} />}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
