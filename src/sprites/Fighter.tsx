import type { ReactNode } from 'react';
import type { Face, Hair, OutfitSprite, SpriteLook, WeaponSprite } from '../game/types';

// Every layer draws in a 200x240 box, facing right, feet at y=228 (spec 13).
// Replace any layer's contents with <image width="200" height="240" href="..."/> to use PNG art.
const INK = '#1b1720';
const line = { stroke: INK, strokeWidth: 5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

const Scarf = ({ sash }: { sash: string }) => (
  <g className="scarf" fill={sash} {...line}>
    <path d="M88 116 C58 104 40 118 8 100 C18 122 30 126 40 126 C34 134 26 138 16 140 C44 150 66 142 92 130 Z" />
  </g>
);

const Body = ({ skin }: { skin: string }) => (
  <g {...line}>
    <path d="M82 168 L70 206 L66 226 L92 226 L98 200 L102 176 Z" fill="#2b2733" />
    <path d="M104 168 L116 200 L118 226 L148 226 L138 200 L128 166 Z" fill="#2b2733" />
    <path d="M71 204 L97 207 M70 214 L95 217 M117 206 L140 203 M118 216 L143 213" stroke="#f6efe0" strokeWidth={6} />
    <path d="M62 226 h34 M116 226 h38" strokeWidth={8} />
    <path d="M76 128 C62 138 58 152 68 164 L80 156 C78 148 80 142 88 136 Z" fill={skin} />
  </g>
);

const Outfit = ({ main, trim, sash }: { main: string; trim: string; sash: string }) => (
  <g {...line}>
    <path d="M78 116 C92 108 116 108 130 116 L132 158 L142 184 L112 178 L104 190 L94 178 L66 184 L78 158 Z" fill={main} />
    <path d="M92 111 L110 142 L122 112" fill="none" stroke={INK} strokeWidth={13} />
    <path d="M92 111 L110 142 L122 112" fill="none" stroke={trim} strokeWidth={5} />
    <path d="M76 150 L133 150 L134 164 L75 164 Z" fill={sash} />
    <path d="M84 164 L78 188 L92 184 L96 164 Z" fill={sash} strokeWidth={4} />
  </g>
);

const Head = ({ skin }: { skin: string }) => (
  <g fill={skin} {...line}>
    <path d="M66 70 C66 36 144 34 146 72 C147 96 130 116 110 116 C86 116 66 98 66 70 Z" />
    <path d="M74 78 C62 70 58 88 74 94" />
  </g>
);

const eyes = (color: string) => (
  <g>
    <path d="M100 72 L118 75 M128 75 L143 71" {...line} strokeWidth={5} />
    <path d="M104 77 L116 78 L114 90 L106 90 Z M130 78 L141 76 L138 89 L132 89 Z" fill="#fff" stroke={INK} strokeWidth={2} />
    <path d="M110 78 h5 v10 h-5 Z M134 78 h5 v9 h-5 Z" fill={color} />
  </g>
);

const FACES: Record<Face, (look: SpriteLook) => ReactNode> = {
  plain: () => <>{eyes(INK)}<path d="M116 102 L130 100" {...line} strokeWidth={4} /></>,
  mask: (l) => <>{eyes(INK)}<path d="M70 92 C90 92 116 96 143 91 C138 106 126 117 110 117 C90 117 74 106 70 92 Z" fill={l.trim} {...line} strokeWidth={4} /></>,
  calm: () => <><path d="M102 82 Q110 88 118 82 M129 82 Q135 87 142 81 M118 102 h10" fill="none" {...line} strokeWidth={4} /><circle cx="125" cy="64" r="4" fill="#7fe0ff" stroke={INK} strokeWidth="2" /></>,
  beads: () => <>{eyes('#8c1f1a')}<path d="M114 103 L130 103" {...line} strokeWidth={4} />{[72, 84, 98, 112, 124].map((x, i) => <circle key={x} cx={x + 6} cy={118 + [0, 7, 10, 7, 0][i]} r="7" fill="#8c1f1a" stroke={INK} strokeWidth="3" />)}</>,
  stitched: () => <path d="M102 74 l12 12 m0 -12 l-12 12 M128 74 l11 12 m0 -12 l-11 12 M98 102 L140 100 M106 97 v9 M116 97 v9 M126 96 v9" fill="none" {...line} strokeWidth={4} />,
  oni: () => <><path d="M96 66 L118 76 M128 76 L146 66" {...line} strokeWidth={7} /><path d="M104 78 L118 80 L112 88 Z M129 80 L142 77 L136 88 Z" fill="#ffd23f" stroke={INK} strokeWidth="3" /><path d="M96 98 L142 97 L136 108 L104 109 Z" fill={INK} /><path d="M102 98 l5 -13 l6 13 Z M126 98 l5 -13 l6 12 Z" fill="#fff" stroke={INK} strokeWidth="3" /></>,
};

const HAIR: Record<Hair, (color: string, look: SpriteLook) => ReactNode> = {
  spiky: (c, l) => (
    <>
      <path d="M66 82 L50 74 L62 64 L42 50 L62 46 L50 22 L76 32 L80 8 L100 26 L118 4 L124 26 L150 18 L142 40 L160 48 L146 60 L148 70 L132 58 L126 70 L112 56 L102 70 L90 58 L80 76 Z" fill={c} {...line} />
      <path d="M70 60 C92 50 124 50 146 58 L146 69 C122 62 94 62 70 71 Z" fill={l.sash} {...line} strokeWidth={4} />
    </>
  ),
  topknot: (c, l) => (
    <>
      <path d="M94 34 C82 20 88 2 108 6 C128 2 126 24 114 34 Z" fill={c} {...line} />
      <path d="M66 74 C58 30 152 24 147 66 C126 52 96 52 78 62 L74 80 Z" fill={c} {...line} />
      <path d="M92 32 L118 32" stroke={l.sash} strokeWidth="8" strokeLinecap="round" />
    </>
  ),
  bald: (_c, l) => (
    <>
      <path d="M82 48 C90 42 98 40 104 40" stroke="#fff" strokeOpacity=".6" strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M67 62 C92 52 124 52 145 60 L146 70 C122 63 92 63 67 73 Z" fill={l.trim} {...line} strokeWidth={4} />
    </>
  ),
  long: (c) => (
    <>
      <path d="M68 60 C48 90 60 130 44 158 C66 160 82 142 82 118 L80 82 Z" fill={c} {...line} />
      <path d="M66 82 C54 22 156 16 149 74 L138 58 L128 70 L112 54 L96 70 L84 62 L80 84 Z" fill={c} {...line} />
    </>
  ),
  ponytail: (c, l) => (
    <>
      <path d="M72 44 C44 30 28 52 34 84 C36 104 24 114 18 120 C44 122 58 100 56 78 C56 66 64 58 76 58 Z" fill={c} {...line} />
      <path d="M66 80 C54 24 156 18 149 70 C132 62 124 52 116 50 C104 62 88 66 78 66 L76 84 Z" fill={c} {...line} />
      <path d="M66 40 L78 56" stroke={l.sash} strokeWidth="9" strokeLinecap="round" />
    </>
  ),
  bob: (c) => (
    <>
      <path d="M70 58 C52 74 54 100 60 118 C72 120 82 112 84 100 L82 76 Z" fill={c} {...line} />
      <path d="M64 84 C50 20 160 16 150 76 C132 72 100 72 82 66 L80 86 Z" fill={c} {...line} />
    </>
  ),
  straw: (c, l) => (
    <>
      <path d="M74 60 L60 84 M84 60 L74 86 M142 60 L152 80" stroke={c} strokeWidth="7" strokeLinecap="round" />
      <path d="M38 62 L106 10 L174 60 C130 72 82 74 38 62 Z" fill={c} {...line} />
      <path d="M106 12 L82 66 M106 12 L132 66 M66 42 L144 40" stroke={l.trim} strokeWidth="4" fill="none" />
    </>
  ),
  horns: (c) => (
    <>
      <path d="M80 42 C60 36 54 18 64 0 C68 16 82 22 96 32 Z M128 34 C142 26 150 14 148 -4 C164 14 160 36 142 46 Z" fill="#f3e3c0" {...line} />
      <path d="M64 86 L48 92 L56 72 L42 62 L60 54 C70 24 140 18 148 60 L136 54 L128 66 L112 52 L98 66 L86 56 L78 80 Z" fill={c} {...line} />
    </>
  ),
};

/** Drawn around the hand at (150,140), pointing up. */
const WEAPONS: Record<WeaponSprite['shape'], (color: string) => ReactNode> = {
  kunai: (c) => <><path d="M150 134 L150 108" stroke="#8a3a2a" strokeWidth="6" /><path d="M150 72 L162 96 L150 112 L138 96 Z" fill={c} /><circle cx="150" cy="158" r="7" fill="none" /></>,
  blade: (c) => <><path d="M145 122 L145 72 L157 60 L157 122 Z" fill={c} /><path d="M138 124 h26" strokeWidth="8" /></>,
  katana: (c) => <><path d="M145 122 C146 80 152 44 170 18 C170 56 164 90 157 122 Z" fill={c} /><path d="M136 124 h30" strokeWidth="8" /><path d="M151 152 L150 172" strokeWidth="9" /></>,
  sickle: (c) => <><path d="M150 164 L150 86" stroke="#6b4423" strokeWidth="9" /><path d="M146 92 C150 62 180 58 194 82 C178 76 164 82 158 98 Z" fill={c} /></>,
  club: (c) => <><path d="M144 158 L136 62 C136 44 168 44 168 62 L157 158 Z" fill={c} /><path d="M143 74 h3 M158 70 h3 M146 92 h3 M157 94 h3" stroke="#f3e3c0" strokeWidth="6" /></>,
  staff: (c) => <><path d="M150 214 L150 38" stroke={INK} strokeWidth="13" /><path d="M150 214 L150 38" stroke={c} strokeWidth="5" /><circle cx="150" cy="30" r="13" fill="none" stroke={INK} strokeWidth="13" /><circle cx="150" cy="30" r="13" fill="none" stroke="#ffd23f" strokeWidth="5" /></>,
};

const WeaponArm = ({ look }: { look: SpriteLook }) => (
  <g className="arm" {...line}>
    {WEAPONS[look.weapon.shape](look.weapon.color)}
    <path d="M120 120 C136 122 144 132 146 144 L130 152 C124 146 118 142 112 140 Z" fill={look.main} />
    <circle cx="149" cy="142" r="11" fill={look.skin} />
  </g>
);

/** A weapon or an outfit on its own, for shop shelves. */
export const WeaponIcon = ({ sprite }: { sprite: WeaponSprite }) => (
  <svg viewBox={sprite.shape === 'staff' || sprite.shape === 'katana' ? '85 15 120 195' : '108 48 92 120'} aria-hidden="true"><g transform="rotate(28 150 112)" {...line}>{WEAPONS[sprite.shape](sprite.color)}</g></svg>
);
export const OutfitIcon = ({ sprite }: { sprite: OutfitSprite }) => (
  <svg viewBox="56 98 96 100" aria-hidden="true"><Outfit {...sprite} /></svg>
);

export type Pose = 'idle' | 'attack' | 'cast' | 'charge' | 'hurt' | 'dodge' | 'stunned' | 'ko' | 'win';

export function Fighter({ look, pose, label }: { look: SpriteLook; pose: Pose; label: string }) {
  return (
    <svg className={`fighter pose-${pose}`} viewBox="0 0 200 240" role="img" aria-label={label}>
      <Scarf sash={look.sash} />
      <Body skin={look.skin} />
      <Outfit main={look.main} trim={look.trim} sash={look.sash} />
      <g className="head">
        <Head skin={look.skin} />
        {FACES[look.face](look)}
        {HAIR[look.hair](look.hairColor, look)}
      </g>
      <WeaponArm look={look} />
    </svg>
  );
}
