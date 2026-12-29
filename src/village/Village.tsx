import type { ReactNode } from 'react';
import { Backdrop } from '../battle/Backdrop';
import { missions } from '../game/data';
import { Fighter } from '../sprites/Fighter';
import type { Save } from '../state/save';
import { playerLook } from '../ui/look';

const INK = '#1b1720';
const Hall = ({ roof, wall, children }: { roof: string; wall: string; children: ReactNode }) => (
  <svg viewBox="0 0 260 250" aria-hidden="true" stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    <path d="M36 246 V122 H224 V246 Z" fill={wall} />
    <path d="M6 134 C36 126 48 106 54 82 H206 C212 106 224 126 254 134 Z" fill={roof} />
    <path d="M74 84 V54 H186 V84 Z" fill={wall} />
    <path d="M44 62 C64 56 76 40 82 18 H178 C184 40 196 56 216 62 Z" fill={roof} />
    {children}
  </svg>
);

const BUILDINGS: { to: string; name: string; art: ReactNode }[] = [
  { to: 'missions', name: 'Mission Board', art: (
    <Hall roof="#d2402b" wall="#f3e2c2">
      <path d="M66 150 H194 V214 H66 Z" fill="#8a5a2b" />
      <path d="M78 160 h30 v34 h-30 Z M116 164 h26 v40 h-26 Z M152 158 h30 v30 h-30 Z" fill="#fff6e2" strokeWidth="4" />
      <path d="M84 170 h18 M84 180 h12 M122 176 h14 M122 186 h14 M158 168 h18 M158 177 h10" strokeWidth="3" />
      <path d="M80 214 V246 M180 214 V246" strokeWidth="8" />
    </Hall>) },
  { to: 'shop', name: 'Shop', art: (
    <Hall roof="#2478c8" wall="#f6d9a0">
      <path d="M58 172 H202 V246 H58 Z" fill="#5a3a2a" />
      <path d="M46 146 H214 L222 176 H38 Z" fill="#fff6e2" />
      <path d="M74 146 L68 176 H98 L100 146 Z M130 146 V176 H160 L156 146 Z M186 146 L192 176 H222 L214 146 Z" fill="#e8432a" />
      <path d="M58 212 H202 V246 H58 Z" fill="#b9834a" />
      <path d="M92 208 L104 184 L112 208 Z" fill="#c9d3d8" /><circle cx="140" cy="198" r="11" fill="#ffd23f" /><path d="M164 208 V188 H184 V208 Z" fill="#7a4fd0" />
    </Hall>) },
  { to: 'academy', name: 'Academy', art: (
    <Hall roof="#2f9e6e" wall="#eaf0dc">
      <path d="M104 246 V176 C104 150 156 150 156 176 V246 Z" fill="#6b3f26" /><path d="M130 158 V246" />
      <path d="M58 158 H88 V194 H58 Z M172 158 H202 V194 H172 Z" fill="#ffd23f" />
      <path d="M130 58 m-17 14 l17 -26 l17 26 Z" fill="#ffd23f" />
    </Hall>) },
  { to: 'training', name: 'Training Yard', art: (
    <Hall roof="#54408f" wall="#e9dcc8">
      <path d="M62 152 H198 V246 H62 Z" fill="#3a2f45" />
      <path d="M130 170 V246" strokeWidth="12" stroke="#8a5a2b" />
      <circle cx="130" cy="192" r="30" fill="#fff6e2" /><circle cx="130" cy="192" r="18" fill="#e8432a" /><circle cx="130" cy="192" r="6" fill="#ffd23f" />
    </Hall>) },
];

export function Village({ save }: { save: Save }) {
  const fresh = missions.filter((m) => m.levelReq <= save.level && !save.missionWins[m.id]).length;
  const badge: Record<string, string> = {
    missions: fresh ? `${fresh} new` : '',
    training: save.statPoints ? `${save.statPoints} to spend` : '',
  };
  return (
    <div className="village">
      <Backdrop pagodas={false} />
      <nav aria-label="Places">
        {BUILDINGS.map((b) => (
          <a key={b.to} href={`#${b.to}`} className="building">
            {b.art}
            <span className="sign">{b.name}</span>
            {badge[b.to] && <span className="badge">{badge[b.to]}</span>}
          </a>
        ))}
      </nav>
      <Fighter look={playerLook(save)} pose="idle" label={save.name} />
    </div>
  );
}
