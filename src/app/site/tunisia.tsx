import { Actor, Part, along } from "../../lib/scroll";
import { Hiker } from "./Hiker";

const NAVY = "#1B2A4A", MID = "#3B4C74", AMBER = "#F5A623", CREAM = "#FFE9BF", RED = "#E70013";

/** Drapeau tunisien, proportions officielles, dans un cadre de 120 × 80. */
export const FlagArt = () => (
  <>
    <rect width="120" height="80" fill={RED} />
    {/* L'emblème garde son sens même quand le décor est en miroir (arabe) */}
    <g className="emblem">
      <circle cx="60" cy="40" r="20" fill="#fff" />
      <circle cx="60" cy="40" r="15" fill={RED} />
      <circle cx="64" cy="40" r="12" fill="#fff" />
      <path d="M55 40 L71.281 34.71 L61.22 48.56 V31.44 L71.281 45.29 Z" fill={RED} />
    </g>
  </>
);

/** Drapeau sur sa hampe, pied à l'origine. */
export function FlagPole({ height = 84, scale = 0.5, pole = NAVY }: { height?: number; scale?: number; pole?: string }) {
  return (
    <g>
      <path d={`M0 0 V${-height}`} stroke={pole} strokeWidth="4" strokeLinecap="round" />
      <g transform={`translate(2 ${-height}) scale(${scale})`}><g className="cloth"><FlagArt /></g></g>
    </g>
  );
}

/** Le même drapeau en pièces mobiles, planté en (x, y) d'un plateau. */
export const FlagParts = ({ height = 84, scale = 0.5, pole = NAVY, x = 0, y = 0 }: { height?: number; scale?: number; pole?: string; x?: number; y?: number }) => (
  <>
    <Part><path d={`M${x} ${y} v${-height}`} stroke={pole} strokeWidth="4" strokeLinecap="round" /></Part>
    <Part className="cloth" origin={[x + 2, y - height + 40 * scale]}><g transform={`translate(${x + 2} ${y - height}) scale(${scale})`}><FlagArt /></g></Part>
  </>
);

export const Flag = ({ label }: { label?: string }) => (
  <svg className="flag-tn" viewBox="0 0 120 80" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}><FlagArt /></svg>
);

function Palm({ x, y, h, lean = 1 }: { x: number; y: number; h: number; lean?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${lean} 1)`} fill="none" stroke={NAVY} strokeLinecap="round">
      <path d={`M0 6 Q2 ${-h * 0.5} 10 ${-h}`} strokeWidth="6" />
      <g transform={`translate(10 ${-h})`}>
        <g className="sway" strokeWidth="5">
          <path d="M0 0 Q-16 -18 -38 -6 M0 0 Q-22 -4 -34 16 M0 0 Q-8 -24 -20 -30 M0 0 Q6 -24 22 -28 M0 0 Q18 -18 40 -4 M0 0 Q22 -2 32 18" />
        </g>
        <path d="M-4 4 L-6 11 M4 4 L6 11" stroke="#C9540A" strokeWidth="6" />
      </g>
    </g>
  );
}

// Greniers voûtés du Sud : [colonne, étage]
const VAULTS = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [0, 1], [1, 1], [2, 1], [4, 1], [5, 1], [1, 2], [4, 2]];
/** Ksar et palmiers, posés sur la dune du fond. */
export function Ksar() {
  return (
    <g>
      <g transform="translate(930 116)">
        {VAULTS.map(([c, f]) => (
          <g key={`${c}${f}`} transform={`translate(${c * 36} ${-f * 30})`}>
            <path d="M0 0 V-22 Q0 -38 18 -38 Q36 -38 36 -22 V0 Z" fill={f % 2 ? "#E9A93F" : "#DE9626"} />
            <path d="M12 0 V-12 Q12 -20 18 -20 Q24 -20 24 -12 V0 Z" fill={NAVY} />
          </g>
        ))}
      </g>
      <Palm x={890} y={128} h={84} lean={-1} /><Palm x={1172} y={134} h={92} /><Palm x={1204} y={128} h={62} />
      <Palm x={560} y={100} h={66} />
    </g>
  );
}

function Camel({ blanket, delay }: { blanket: string; delay: number }) {
  const leg = (x: number, back: boolean) => (
    <Part className={back ? "stride stride-b" : "stride"} origin={[x, -42]} delay={delay}>
      <path d={`M${x} -42 L${x - 1} -22 L${x + 1} 0`} stroke={back ? "#2B3B62" : NAVY} strokeWidth="6.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Part>
  );
  return (
    <>
      {leg(-22, true)}{leg(24, true)}{leg(-27, false)}{leg(19, false)}
      <Part><g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-36 -52 Q-44 -44 -42 -32" stroke={NAVY} strokeWidth="3" />
      <path d="M26 -50 C44 -40 44 -62 50 -82" stroke={NAVY} strokeWidth="11" />
      <path d="M50 -84 L64 -79" stroke={NAVY} strokeWidth="10" /><path d="M46 -88 L44 -95" stroke={NAVY} strokeWidth="4" />
      <path d="M-36 -52 C-32 -64 -18 -62 -11 -76 C-5 -88 7 -88 12 -76 C17 -63 28 -64 32 -54 C36 -40 22 -34 0 -34 C-24 -34 -40 -38 -36 -52 Z" fill={NAVY} />
      <path d="M-13 -74 C-6 -89 8 -89 14 -74 L18 -48 H-17 Z" fill={blanket} />
      <path d="M-15 -60 H16" stroke="#fff" strokeWidth="3" strokeDasharray="2 7" />
      <path d="M-15 -48 v5 M-7 -48 v5 M1 -48 v5 M9 -48 v5 M16 -48 v5" stroke={CREAM} strokeWidth="2.5" />
      </g></Part>
    </>
  );
}

// Profil de la dune de devant : mêmes points que son tracé
const DUNE = [[-200, 120, -20, 90, 120, 190, 380, 196], [380, 196, 640, 200, 820, 84, 1040, 92], [1040, 92, 1240, 100, 1380, 200, 1700, 176]];
function duneY(x: number) {
  const s = DUNE.find((c) => x <= c[6]) ?? DUNE[2];
  const at = (t: number, i: number) => (1 - t) ** 3 * s[i] + 3 * (1 - t) ** 2 * t * s[i + 2] + 3 * (1 - t) * t * t * s[i + 4] + t ** 3 * s[i + 6];
  let a = 0, b = 1;
  for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (at(m, 0) < x) a = m; else b = m; }
  return at(a, 1);
}
/** Le guide mène la caravane, qui suit la crête de la dune. */
export function Caravan() {
  const lead = (v: number) => 548 + v * 820;
  return <>
    <Actor parts at={[0.05, 0.95]} frames={along((v) => [lead(v), duneY(lead(v)) + 3])} rest={`translate(${lead(0.55)}%, ${duneY(lead(0.55)) + 3}%)`}><Hiker shirt="#fff" legs={NAVY} pack={MID} chechia delay={0.2} /></Actor>
    {[RED, MID, RED].map((c, i) => {
    const x = (v: number) => 420 - i * 118 + v * 820;
    return <Actor key={i} parts at={[0.05, 0.95]} frames={along((v) => [x(v), duneY(x(v)) + 3])} rest={`translate(${x(0.55)}%, ${duneY(x(0.55)) + 3}%)`}><Camel blanket={c} delay={i * 0.4} /></Actor>;
  })}</>;
}

function House({ x, w, h, door, dome }: { x: number; w: number; h: number; door?: number; dome?: boolean }) {
  return (
    <g transform={`translate(${x} 0)`}>
      {dome && <path d={`M${w / 2 - 20} ${-h} a20 20 0 0 1 40 0 Z`} fill="#fff" />}
      {dome && <path d={`M${w / 2} ${-h - 20} v-9`} stroke={AMBER} strokeWidth="3" strokeLinecap="round" />}
      <rect y={-h} width={w} height={h + 40} fill="#fff" />
      <rect x={w - 9} y={-h} width="9" height={h + 40} fill="#DDE2EC" />
      <rect x="-3" y={-h - 4} width={w + 6} height="6" fill="#fff" /><rect x="-3" y={-h + 2} width={w + 6} height="2.5" fill="#C9D0DE" />
      {door !== undefined && (
        <g transform={`translate(${door} 0)`}>
          <path d="M-3 4 V-28 Q-3 -45 14 -45 Q31 -45 31 -28 V4 Z" fill={AMBER} />
          <path d="M1 4 V-27 Q1 -41 14 -41 Q27 -41 27 -27 V4 Z" fill="#2F5FA8" />
          <path d="M14 -40 V4" stroke={NAVY} strokeWidth="1.6" />
          {[[8, -29], [20, -29], [8, -20], [20, -20], [8, -11], [20, -11]].map(([a, b]) => <circle key={`${a}${b}`} cx={a} cy={b} r="1.7" fill={NAVY} />)}
        </g>
      )}
    </g>
  );
}
const Grille = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`}><path d="M0 0 h18 v20 h-18 Z" fill="#2F5FA8" /><path d="M6 0 v20 M12 0 v20 M0 7 h18 M0 14 h18" stroke="#fff" strokeWidth="1.4" /></g>;

/** Maisons blanches et portes bleues de Sidi Bou Saïd, au bord de l'eau. */
export function SidiBouSaid() {
  return (
    <g transform="translate(0 176)">
      {/* La colline, puis les rochers du rivage : le village est posé sur la terre, pas sur l'eau */}
      <path d="M470 40 Q560 4 640 -22 Q720 -84 850 -96 Q1000 -106 1080 -46 Q1150 -14 1270 40 Z" fill="#F6D596" />
      <path d="M850 -96 Q1000 -106 1080 -46 Q1150 -14 1270 40 H1120 Q1040 -60 850 -96 Z" fill="#EFC67B" />
      <Palm x={640} y={2} h={82} lean={-1} />
      <House x={776} w={74} h={104} /><Grille x={798} y={-88} />
      <House x={690} w={96} h={66} door={32} dome />
      <House x={934} w={40} h={132} /><path d="M930 -132 L954 -158 L978 -132 Z" fill="#2F5FA8" /><Grille x={943} y={-116} />
      <House x={840} w={104} h={78} door={16} /><Grille x={900} y={-58} />
      <House x={966} w={92} h={58} door={30} dome />
      <Palm x={1086} y={4} h={70} />
      <path d="M560 40 L588 8 L622 2 L650 -6 L690 0 H1060 L1096 -4 L1130 6 L1172 40 Z" fill="#DDA552" /><path d="M650 -6 L690 0 H1060 L1096 -4 L1070 12 H700 Z" fill="#F0C27A" />
      <path d="M352 14 q26 12 60 0 l-8 14 h-42 Z" fill={NAVY} /><path d="M380 10 V-44 L346 6 Z" fill="#fff" /><path d="M385 8 V-38 L412 6 Z" fill="#DDE2EC" />
    </g>
  );
}

/** Chéchia rouge, posée sur la tête d'un randonneur. */
export const Chechia = () => <><path d="M-4 -75 Q-3 -87 5 -87 Q13 -87 13 -76 Z" fill="#C8102E" stroke="none" /><path d="M5 -87 Q-4 -88 -6 -78" stroke={NAVY} strokeWidth="2" /></>;
