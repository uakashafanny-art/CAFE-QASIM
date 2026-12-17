import React, { useId } from 'react';

interface SceneConfig {
  captionNode: React.ReactNode;
  renderSvg: (ids: SceneIds) => React.ReactNode;
}

interface SceneIds {
  soft: string;
  soft2: string;
  turb: string;
  fireG: string;
  glowG: string;
  steel: string;
  sauce: string;
  bunG: string;
  chaiG: string;
  parG: string;
  cupclip: string;
}

function SteamP({ x, y, d, sc = 1, ids }: { x: number; y: number; d: number; sc?: number; ids: SceneIds }) {
  return (
    <g className="steam-p" style={{ animationDelay: `${d}s` }} filter={`url(#${ids.soft2})`}>
      <path
        className="wisp"
        style={{ animationDelay: `${d}s` }}
        d={`M${x} ${y} q-10 -16 0 -30 q10 -14 0 -28`}
        fill="none"
        stroke="#fff"
        strokeWidth={6 * sc}
        strokeLinecap="round"
      />
    </g>
  );
}

function Smoke({ cx, y, n, spread = 38, ids }: { cx: number; y: number; n: number; spread?: number; ids: SceneIds }) {
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const x = cx + (i - (n - 1) / 2) * spread;
        return (
          <ellipse
            key={i}
            className={i % 2 ? 'puffL' : 'puff'}
            style={{ animationDelay: `${i * 0.55}s` }}
            cx={x}
            cy={y}
            rx={20 + i * 3}
            ry={13}
            fill="#e7e5e4"
            opacity="0.5"
            filter={`url(#${ids.soft})`}
          />
        );
      })}
    </>
  );
}

function Flames({ cx, y, n, ids }: { cx: number; y: number; n: number; ids: SceneIds }) {
  return (
    <>
      <ellipse className="glowp" cx={cx} cy={y - 8} rx={105} ry={34} fill={`url(#${ids.glowG})`} />
      <g filter={`url(#${ids.turb})`}>
        {Array.from({ length: n }).map((_, i) => {
          const x = cx + (i - (n - 1) / 2) * 30;
          const h = 38 + ((i * 17) % 24);
          return (
            <g key={i} className="flame" style={{ animationDelay: `${i * 0.09}s` }}>
              <path
                d={`M${x} ${y} q-16 -${h * 0.55} 0 -${h} q16 ${h * 0.45} 0 ${h} Z`}
                fill={`url(#${ids.fireG})`}
                opacity="0.95"
              />
            </g>
          );
        })}
      </g>
    </>
  );
}

function Spoon({ x, y, len, ids }: { x: number; y: number; len: number; ids: SceneIds }) {
  return (
    <g className="stir">
      <rect x={x - 4} y={y - len} width={8} height={len} rx={4} fill={`url(#${ids.steel})`} />
      <ellipse cx={x} cy={y} rx={18} ry={11} fill={`url(#${ids.steel})`} />
      <ellipse cx={x} cy={y - 2} rx={12} ry={7} fill="#78716c" />
    </g>
  );
}

function Sparks({ cx, y, n }: { cx: number; y: number; n: number }) {
  return (
    <>
      {Array.from({ length: n }).map((_, i) => (
        <circle
          key={i}
          className="spark"
          style={{ animationDelay: `${i * 0.42}s` }}
          cx={cx + (i - (n - 1) / 2) * 34}
          cy={y}
          r={2.6 + (i % 3)}
          fill="#fde047"
        />
      ))}
    </>
  );
}

const SAB_COLORS = ['#f59e0b', '#dc2626', '#16a34a', '#facc15', '#ea580c', '#fef3c7'];
const PARATHA_SPOTS: Array<[number, number]> = [
  [170, 78],
  [226, 74],
  [244, 112],
  [184, 130],
  [150, 108],
  [214, 104],
  [196, 86],
];
const KARAHI_BOTIS: Array<[number, number]> = [
  [152, 90],
  [200, 98],
  [248, 89],
  [178, 100],
  [226, 101],
];
const MEAT_COLORS = ['#b45309', '#92400e', '#dc2626', '#16a34a', '#b45309'];
const SESAME_SEEDS: Array<[number, number]> = [
  [150, 74],
  [185, 63],
  [220, 74],
  [168, 84],
  [205, 84],
];

export const SCENES: Record<string, SceneConfig> = {
  Sab: {
    captionNode: (
      <>
        Garam Garam <span>Sab Kuch</span> — Tap Karein Category
      </>
    ),
    renderSvg: (ids) => (
      <>
        <g className="spin-slow">
          <circle cx={200} cy={88} r={62} fill="#134e42" stroke="#fb923c" strokeWidth={3} />
          {[0, 60, 120, 180, 240, 300].map((a, idx) => (
            <circle
              key={a}
              cx={200 + 42 * Math.cos((a * Math.PI) / 180)}
              cy={88 + 42 * Math.sin((a * Math.PI) / 180)}
              r={17}
              fill={SAB_COLORS[idx]}
            />
          ))}
          <circle cx={200} cy={88} r={19} fill="#fff7ed" />
        </g>
        <Smoke cx={200} y={30} n={4} spread={42} ids={ids} />
        <Flames cx={200} y={182} n={6} ids={ids} />
      </>
    ),
  },
  Nashta: {
    captionNode: (
      <>
        Tawa Par <span>Ghoomta Paratha</span> — Makhan Pighal Raha
      </>
    ),
    renderSvg: (ids) => (
      <>
        <ellipse cx={200} cy={122} rx={112} ry={27} fill="#111" />
        <ellipse cx={200} cy={115} rx={104} ry={24} fill="#292524" />
        <ellipse cx={200} cy={112} rx={88} ry={19} fill="#44403c" />
        <g className="paratha">
          <g className="spin">
            <circle cx={200} cy={104} r={59} fill={`url(#${ids.parG})`} />
            <circle cx={200} cy={104} r={59} fill="none" stroke="#92400e" strokeWidth={4} />
            {PARATHA_SPOTS.map((p, idx) => (
              <ellipse key={idx} cx={p[0]} cy={p[1]} rx={14} ry={8} fill="#b45309" opacity="0.8" />
            ))}
            <path d="M148 84 q52 -28 104 0" fill="none" stroke="#fff7cc" strokeWidth={5} strokeLinecap="round" opacity="0.8" />
          </g>
        </g>
        <g className="bob">
          <rect x={184} y={48} width={32} height={17} rx={5} fill="#fef08a" stroke="#eab308" strokeWidth={2} />
          <path className="drip" d="M192 65 h7 v14 q-3 6 -7 0 Z" fill="#fde047" />
        </g>
        <Smoke cx={200} y={48} n={4} spread={44} ids={ids} />
        <SteamP x={160} y={54} d={0} ids={ids} />
        <SteamP x={242} y={54} d={1.2} ids={ids} />
        <Flames cx={200} y={184} n={6} ids={ids} />
      </>
    ),
  },
  Salan: {
    captionNode: (
      <>
        Deg Mein <span>Ubalta Salan</span> — Chamcha Ghoom Raha
      </>
    ),
    renderSvg: (ids) => (
      <>
        <path d="M112 80 h176 l-15 68 a15 15 0 0 1 -15 12 h-116 a15 15 0 0 1 -15 -12 Z" fill="#333" />
        <path d="M112 80 h176 l-4 18 h-168 Z" fill="#57534e" />
        <ellipse cx={200} cy={80} rx={88} ry={18} fill="#78716c" />
        <ellipse cx={200} cy={80} rx={78} ry={15} fill={`url(#${ids.sauce})`} />
        <ellipse cx={200} cy={78} rx={54} ry={10} fill="#ea580c" opacity="0.85" />
        {[142, 172, 202, 232, 256].map((x, i) => (
          <circle
            key={x}
            className="bubble"
            style={{ animationDelay: `${i * 0.34}s` }}
            cx={x}
            cy={76}
            r={5 + (i % 3) * 2}
            fill="#fdba74"
          />
        ))}
        <Spoon x={236} y={74} len={84} ids={ids} />
        <Smoke cx={200} y={52} n={5} spread={40} ids={ids} />
        <Flames cx={200} y={186} n={7} ids={ids} />
      </>
    ),
  },
  Karahi: {
    captionNode: (
      <>
        Karahi Se <span>Dhuaan Uth Raha</span> — Aag Neeche
      </>
    ),
    renderSvg: (ids) => (
      <>
        <path
          d="M88 96 q-26 -4 -30 -22 M312 96 q26 -4 30 -22"
          fill="none"
          stroke={`url(#${ids.steel})`}
          strokeWidth={8}
          strokeLinecap="round"
        />
        <path d="M100 94 a100 56 0 0 0 200 0 Z" fill="#171412" />
        <path d="M100 94 a100 56 0 0 0 200 0" fill="none" stroke="#a8a29e" strokeWidth={4} />
        <ellipse cx={200} cy={94} rx={100} ry={20} fill="#292524" />
        <ellipse cx={200} cy={94} rx={89} ry={16} fill={`url(#${ids.sauce})`} />
        <ellipse cx={200} cy={92} rx={63} ry={11} fill="#f97316" opacity="0.9" />
        {KARAHI_BOTIS.map((p, idx) => (
          <ellipse key={idx} cx={p[0]} cy={p[1]} rx={15} ry={7} fill="#7c2d12" />
        ))}
        {[160, 205, 242].map((x, i) => (
          <circle
            key={x}
            className="bubble"
            style={{ animationDelay: `${i * 0.4}s` }}
            cx={x}
            cy={90}
            r={6}
            fill="#fdba74"
          />
        ))}
        <circle cx={172} cy={87} r={5} fill="#22c55e" />
        <circle cx={232} cy={95} r={5} fill="#22c55e" />
        <circle cx={204} cy={85} r={4} fill="#ef4444" />
        <Spoon x={242} y={88} len={92} ids={ids} />
        <Smoke cx={200} y={62} n={6} spread={36} ids={ids} />
        <SteamP x={150} y={70} d={0.2} sc={1.2} ids={ids} />
        <SteamP x={252} y={70} d={1.1} sc={1.2} ids={ids} />
        <Flames cx={200} y={188} n={8} ids={ids} />
        <Sparks cx={200} y={168} n={5} />
      </>
    ),
  },
  BBQ: {
    captionNode: (
      <>
        Seekhein <span>Ghoom Rahi Hain</span> — Koylon Par BBQ
      </>
    ),
    renderSvg: (ids) => (
      <>
        <rect x={88} y={130} width={224} height={18} rx={9} fill="#1c1917" />
        {[112, 146, 180, 214, 248, 282].map((x, i) => (
          <circle
            key={x}
            className="glowp"
            style={{ animationDelay: `${i * 0.18}s` }}
            cx={x}
            cy={130}
            r={14}
            fill={i % 2 ? '#ea580c' : '#991b1b'}
          />
        ))}
        {[0, 1, 2].map((i) => {
          const y = 56 + i * 27;
          return (
            <g key={i} className="seekh" style={{ animationDelay: `${i * 0.5}s` }}>
              <rect x={80} y={y} width={240} height={5} rx={2.5} fill={`url(#${ids.steel})`} />
              <circle cx={82} cy={y + 2} r={7} fill="#92400e" />
              <g className="meat" style={{ animationDelay: `${i * 0.5}s` }}>
                {[0, 1, 2, 3, 4].map((j) => (
                  <g key={j}>
                    <rect x={122 + j * 36} y={y - 12} width={29} height={29} rx={9} fill={MEAT_COLORS[j]} />
                    <rect x={127 + j * 36} y={y - 9} width={18} height={7} rx={3.5} fill="#fff" opacity="0.28" />
                  </g>
                ))}
              </g>
            </g>
          );
        })}
        <Smoke cx={200} y={44} n={5} spread={42} ids={ids} />
        <Sparks cx={200} y={124} n={7} />
        <Flames cx={200} y={184} n={6} ids={ids} />
      </>
    ),
  },
  'Fast Food': {
    captionNode: (
      <>
        Burger <span>Upar Se Ban Raha</span> — Layers Ikattha
      </>
    ),
    renderSvg: (ids) => (
      <>
        <ellipse cx={185} cy={158} rx={92} ry={14} fill="#0f766e" />
        <ellipse cx={185} cy={154} rx={76} ry={11} fill="#14b8a6" />
        <g className="layer" style={{ animationDelay: '0s' }}>
          <path d="M118 136 h134 a12 12 0 0 1 -12 18 h-110 a12 12 0 0 1 -12 -18 Z" fill={`url(#${ids.bunG})`} />
        </g>
        <g className="layer" style={{ animationDelay: '0.45s' }}>
          <rect x={120} y={120} width={130} height={17} rx={8} fill="#6b2d12" />
          <rect x={132} y={123} width={106} height={5} rx={2.5} fill="#a16207" opacity="0.7" />
        </g>
        <g className="layer" style={{ animationDelay: '0.9s' }}>
          <path
            className="drip"
            d="M122 112 h126 v9 q-13 17 -26 2 q-11 15 -26 0 q-15 13 -28 -2 q-13 13 -28 -4 q-10 8 -18 -2 Z"
            fill="#facc15"
          />
        </g>
        <g className="layer" style={{ animationDelay: '1.35s' }}>
          {[142, 185, 228].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy={106} rx={24} ry={9} fill="#dc2626" />
              <ellipse cx={x} cy={103} rx={15} ry={5} fill="#f87171" />
            </g>
          ))}
        </g>
        <g className="layer" style={{ animationDelay: '1.8s' }}>
          <path d="M116 98 q17 15 34 0 q17 15 35 0 q17 15 34 0 q17 15 35 0 l0 9 l-138 0 Z" fill="#22c55e" />
        </g>
        <g className="layer" style={{ animationDelay: '2.25s' }}>
          <path d="M118 98 a67 43 0 0 1 134 0 Z" fill={`url(#${ids.bunG})`} />
          {SESAME_SEEDS.map((p, idx) => (
            <ellipse
              key={idx}
              cx={p[0]}
              cy={p[1]}
              rx={6.5}
              ry={3.5}
              fill="#fef3c7"
              transform={`rotate(-18 ${p[0]} ${p[1]})`}
            />
          ))}
        </g>
        <g>
          <path d="M292 98 h46 l-7 54 h-32 Z" fill="#dc2626" />
          <path d="M292 98 h46 l-2 14 h-42 Z" fill="#facc15" />
          {[301, 313, 325].map((x, i) => (
            <rect
              key={x}
              x={x}
              y={64 - i * 6}
              width={9}
              height={46}
              rx={4}
              fill="#fde047"
              transform={`rotate(${i * 8 - 8} ${x} 102)`}
            />
          ))}
        </g>
        <Smoke cx={185} y={42} n={3} spread={40} ids={ids} />
        <SteamP x={315} y={58} d={1} sc={0.8} ids={ids} />
      </>
    ),
  },
  'Chai & Drinks': {
    captionNode: (
      <>
        Chai <span>Cup Mein Gir Rahi</span> — Karak Doodh Patti
      </>
    ),
    renderSvg: (ids) => (
      <>
        <g className="kettle">
          <path
            d="M92 30 q44 -24 76 4 l8 34 q2 20 -18 24 l-52 4 q-20 0 -22 -20 Z"
            fill={`url(#${ids.steel})`}
          />
          <path d="M166 44 l42 22 -8 12 -38 -14 Z" fill="#a8a29e" />
          <path d="M96 34 q-28 10 -20 38" fill="none" stroke="#78716c" strokeWidth={8} strokeLinecap="round" />
          <circle cx={130} cy={22} r={8} fill="#292524" />
        </g>
        <path
          className="pour flowline"
          d="M204 72 q10 22 8 44"
          fill="none"
          stroke="#d97706"
          strokeWidth={7}
          strokeLinecap="round"
        />
        <path
          d="M204 72 q10 22 8 44"
          fill="none"
          stroke="#f59e0b"
          strokeWidth={3}
          strokeLinecap="round"
          opacity="0.8"
        />
        <ellipse cx={238} cy={164} rx={86} ry={14} fill="#0f766e" />
        <ellipse cx={238} cy={160} rx={70} ry={11} fill="#14b8a6" />
        <clipPath id={ids.cupclip}>
          <path d="M184 108 h108 l-9 44 a13 13 0 0 1 -13 11 h-64 a13 13 0 0 1 -13 -11 Z" />
        </clipPath>
        <g clipPath={`url(#${ids.cupclip})`}>
          <rect x={180} y={104} width={116} height={66} fill="#fff7ed" />
          <g className="fillup">
            <rect x={180} y={108} width={116} height={62} fill={`url(#${ids.chaiG})`} />
          </g>
        </g>
        <path
          d="M184 108 h108 l-9 44 a13 13 0 0 1 -13 11 h-64 a13 13 0 0 1 -13 -11 Z"
          fill="none"
          stroke="#fff7ed"
          strokeWidth={4}
        />
        <path d="M292 118 q38 4 31 27 q-6 21 -38 18" fill="none" stroke="#fff7ed" strokeWidth={10} />
        <ellipse cx={238} cy={108} rx={54} ry={10} fill="#92400e" />
        <ellipse className="ripple" cx={214} cy={108} rx={20} ry={5} fill="none" stroke="#fde68a" strokeWidth={3} />
        <ellipse
          className="ripple"
          style={{ animationDelay: '0.7s' }}
          cx={214}
          cy={108}
          rx={20}
          ry={5}
          fill="none"
          stroke="#fde68a"
          strokeWidth={3}
        />
        {[0, 1, 2, 3].map((i) => {
          const dx = [-26, -10, 14, 28][i];
          return (
            <circle
              key={i}
              className="splash"
              style={{
                animationDelay: `${i * 0.22}s`,
                ['--dx' as string]: `${dx}px`,
              }}
              cx={212}
              cy={106}
              r={3.5}
              fill="#f59e0b"
            />
          );
        })}
        <Smoke cx={248} y={88} n={4} spread={34} ids={ids} />
        <SteamP x={226} y={92} d={0.3} ids={ids} />
        <SteamP x={262} y={92} d={1.2} ids={ids} />
      </>
    ),
  },
};

export interface CategorySceneProps {
  categoryName: string;
  caption?: string | null;
  staticMode?: boolean;
}

export function CategoryScene({ categoryName, caption, staticMode = false }: CategorySceneProps) {
  const reactUid = useId().replace(/:/g, '');
  const ids: SceneIds = {
    soft: `cq-soft-${reactUid}`,
    soft2: `cq-soft2-${reactUid}`,
    turb: `cq-turb-${reactUid}`,
    fireG: `cq-fireG-${reactUid}`,
    glowG: `cq-glowG-${reactUid}`,
    steel: `cq-steel-${reactUid}`,
    sauce: `cq-sauce-${reactUid}`,
    bunG: `cq-bunG-${reactUid}`,
    chaiG: `cq-chaiG-${reactUid}`,
    parG: `cq-parG-${reactUid}`,
    cupclip: `cq-cupclip-${reactUid}`,
  };

  const scene = SCENES[categoryName] ?? SCENES.Sab;
  const trimmedCaption = caption?.trim();

  return (
    <div className={`scene${staticMode ? ' scene-static' : ''}`}>
      <div className="scshade" />
      <svg
        className="sc"
        viewBox="0 0 400 190"
        preserveAspectRatio="xMidYMid meet"
        aria-label={`${categoryName} animation`}
      >
        <defs>
          <filter id={ids.soft} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
          <filter id={ids.soft2} x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
          <filter id={ids.turb} x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035 0.09" numOctaves={2} seed={7} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={13} />
          </filter>
          <radialGradient id={ids.fireG} cx="50%" cy="88%" r="75%">
            <stop offset="0%" stopColor="#fff7cc" />
            <stop offset="32%" stopColor="#facc15" />
            <stop offset="62%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#dc2626" stopOpacity="0.15" />
          </radialGradient>
          <radialGradient id={ids.glowG}>
            <stop offset="0%" stopColor="#fb923c" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={ids.steel} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e7e5e4" />
            <stop offset="45%" stopColor="#a8a29e" />
            <stop offset="100%" stopColor="#57534e" />
          </linearGradient>
          <linearGradient id={ids.sauce} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f97316" />
            <stop offset="55%" stopColor="#c2410c" />
            <stop offset="100%" stopColor="#7c2d12" />
          </linearGradient>
          <linearGradient id={ids.bunG} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fbbf24" />
            <stop offset="70%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
          <linearGradient id={ids.chaiG} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
          <radialGradient id={ids.parG}>
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="65%" stopColor="#f5c26b" />
            <stop offset="100%" stopColor="#b45309" />
          </radialGradient>
        </defs>
        {scene.renderSvg(ids)}
      </svg>
      <div className="cap">{trimmedCaption ? trimmedCaption : scene.captionNode}</div>
    </div>
  );
}
