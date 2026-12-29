const INK = '#1b1720';

export const Pagoda = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} stroke={INK} strokeWidth="4" strokeLinejoin="round">
    <path d="M-62 0 V-52 H62 V0 Z" fill="#f3e2c2" />
    <path d="M-42 0 V-36 H-18 V0 Z M18 0 V-36 H42 V0 Z" fill="#7b4a35" />
    <path d="M-100 -46 C-74 -52 -62 -68 -56 -84 H56 C62 -68 74 -52 100 -46 Z" fill="#d2402b" />
    <path d="M-42 -84 V-122 H42 V-84 Z" fill="#f3e2c2" />
    <path d="M-14 -84 V-110 H14 V-84 Z" fill="#ffd23f" />
    <path d="M-74 -116 C-52 -122 -42 -138 -36 -154 H36 C42 -138 52 -122 74 -116 Z" fill="#d2402b" />
    <path d="M0 -154 V-178" />
  </g>
);

const Lantern = ({ x, y }: { x: number; y: number }) => (
  <g className="lantern" style={{ transformOrigin: `${x}px ${y}px` }} stroke={INK} strokeWidth="4">
    <path d={`M${x} ${y} v18`} />
    <ellipse cx={x} cy={y + 42} rx="22" ry="25" fill="#e8432a" />
    <path d={`M${x - 8} ${y + 20} q-7 22 0 44 M${x + 8} ${y + 20} q7 22 0 44`} fill="none" stroke="#ffb347" strokeWidth="3" />
    <path d={`M${x - 11} ${y + 18} h22 M${x - 11} ${y + 67} h22`} strokeWidth="6" />
  </g>
);

export const Backdrop = ({ pagodas = true }: { pagodas?: boolean }) => (
  <svg className="backdrop" viewBox="0 0 1200 620" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="1200" height="620" fill="#6cc5cf" />
    <circle cx="600" cy="250" r="150" fill="#fff0bd" />
    <g fill="#e9f7ee">
      <path d="M90 170 h190 a26 26 0 0 0 -30 -38 a44 44 0 0 0 -82 -8 a34 34 0 0 0 -58 18 a16 16 0 0 0 -20 28 Z" />
      <path d="M900 130 h180 a24 24 0 0 0 -28 -34 a42 42 0 0 0 -78 -6 a32 32 0 0 0 -54 16 a14 14 0 0 0 -20 24 Z" />
    </g>
    <path d="M0 400 L150 230 L260 330 L420 190 L590 360 L760 220 L900 330 L1040 210 L1200 350 V620 H0 Z" fill="#4a9fa8" />
    <path d="M0 440 C160 350 300 360 460 410 C640 340 800 350 960 400 C1060 350 1140 360 1200 380 V620 H0 Z" fill="#3f8a63" />
    {pagodas && <><Pagoda x={150} y={442} s={0.95} />
    <Pagoda x={395} y={440} s={0.62} />
    <Pagoda x={835} y={440} s={0.7} />
    <Pagoda x={1065} y={444} s={1.05} /></>}
    <g stroke={INK} strokeWidth="4">
      <rect x="-10" y="428" width="1220" height="46" fill="#f3e2c2" />
      <path d="M-10 432 H1210 V416 H-10 Z" fill="#5a4a52" />
    </g>
    <rect y="472" width="1200" height="150" fill="#dcae6b" />
    <path d="M0 472 H1200" stroke={INK} strokeWidth="4" />
    <g fill="#c79551">
      <path d="M60 520 h210 l-20 9 h-210 Z M420 560 h260 l-24 10 h-260 Z M820 512 h190 l-20 9 h-190 Z M930 592 h240 l-24 10 h-240 Z M150 598 h170 l-16 8 h-170 Z" />
    </g>
    <path d="M-10 60 Q300 190 600 96 T1210 60" fill="none" stroke={INK} strokeWidth="5" />
    <Lantern x={120} y={102} /><Lantern x={330} y={139} /><Lantern x={600} y={96} /><Lantern x={860} y={54} /><Lantern x={1080} y={52} />
  </svg>
);
