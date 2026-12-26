import { AMBER, CREAM, FAR, MID, NAVY } from "./scenery";

/**
 * Dessin affiché tant qu'une activité n'a pas de photo. Il est choisi d'après le nom,
 * et sa couleur varie pour que deux voisines ne se ressemblent pas.
 */
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const DEEP = "#C97F10";
type Tone = { sky: string; far: string; near: string; ink: string; pop: string };
const TONES: Tone[] = [
  { sky: "#FFC45C", far: AMBER, near: NAVY, ink: NAVY, pop: "#fff" },
  { sky: "#DDE2EC", far: FAR, near: NAVY, ink: NAVY, pop: AMBER },
  { sky: CREAM, far: "#F3C877", near: DEEP, ink: NAVY, pop: AMBER },
  { sky: MID, far: "#2A3A60", near: "#142039", ink: "#fff", pop: AMBER },
];

const Die = ({ x, y, r, c, dot, pips }: { x: number; y: number; r: number; c: string; dot: string; pips: number[][] }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}><rect x="-42" y="-42" width="84" height="84" rx="12" fill={c} />{pips.map(([a, b]) => <circle key={`${a}${b}`} cx={a * 21} cy={b * 21} r="8.5" fill={dot} />)}</g>
);
const Person = ({ x, c, s = 1 }: { x: number; c: string; s?: number }) => (
  <g transform={`translate(${x} 236) scale(${s})`} fill="none" stroke={c} strokeLinecap="round" strokeLinejoin="round">
    <path d="M0 -58 V-30 M0 -30 L-12 0 M0 -30 L12 0" strokeWidth="13" /><path d="M0 -56 L-24 -84 M0 -56 L24 -84" strokeWidth="9" /><circle cy="-80" r="13" fill={c} stroke="none" />
  </g>
);

const ART: [RegExp, (t: Tone) => React.ReactNode][] = [
  [/\barc\b|fantou|flech|dart|cible/, (t) => <>
    <path d="M168 238 L150 268 M232 238 L250 268" stroke={t.ink} strokeWidth="9" strokeLinecap="round" />
    <circle cx="200" cy="168" r="82" fill="#fff" /><circle cx="200" cy="168" r="64" fill={NAVY} /><circle cx="200" cy="168" r="45" fill="#fff" /><circle cx="200" cy="168" r="26" fill={AMBER} />
    <path d="M200 168 L318 96" stroke={DEEP} strokeWidth="7" strokeLinecap="round" /><path d="M300 107 L306 84 L330 70 L326 90 L344 100 L320 114 Z" fill={AMBER} stroke={NAVY} strokeWidth="4" strokeLinejoin="round" />
  </>],
  [/paint/, (t) => <>
    <path d="M150 92 C176 62 204 96 232 82 C268 64 286 104 268 132 C254 154 296 170 276 200 C258 226 226 200 204 218 C178 240 138 226 144 194 C150 168 112 164 116 134 C119 110 138 108 150 92 Z" fill={t.pop} />
    {[[112, 84, 13], [300, 92, 10], [310, 224, 15], [98, 214, 9], [128, 58, 7]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={t.pop} />)}
    <circle cx="196" cy="148" r="34" fill={t.ink} /><path d="M182 138 a18 18 0 0 1 14 -12" stroke={t.sky} strokeWidth="6" strokeLinecap="round" fill="none" />
  </>],
  [/kayak|river|eau|water|peche|bateau/, (t) => <>
    <path d="M0 196 H400 V300 H0 Z" fill="#2F5F9E" />
    <path d="M118 188 L282 132" stroke={t.ink} strokeWidth="7" strokeLinecap="round" /><ellipse cx="112" cy="190" rx="20" ry="9" transform="rotate(-19 112 190)" fill={AMBER} /><ellipse cx="288" cy="130" rx="20" ry="9" transform="rotate(-19 288 130)" fill={AMBER} />
    <path d="M200 196 V152" stroke="#fff" strokeWidth="26" strokeLinecap="round" /><circle cx="200" cy="118" r="17" fill="#A9693C" /><path d="M181 114 a19 19 0 0 1 38 0 Z" fill={NAVY} />
    <path d="M82 188 H318 Q296 224 252 224 H148 Q104 224 82 188 Z" fill={AMBER} /><path d="M82 188 H318 L312 197 H88 Z" fill={DEEP} />
    <path d="M40 246 q14 -11 28 0 t28 0 M176 254 q14 -11 28 0 t28 0 M296 242 q14 -11 28 0 t28 0" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" />
  </>],
  [/tente|camping|bivouac/, (t) => <>
    <circle cx="312" cy="74" r="24" fill={t.pop} />
    <path d="M196 96 L316 246 H76 Z" fill={AMBER} /><path d="M196 96 L316 246 H350 L226 92 Z" fill={DEEP} /><path d="M196 150 L236 246 H156 Z" fill="#142039" /><path d="M196 150 L236 246 L252 238 Z" fill={CREAM} />
    <path d="M190 98 L204 80 M202 98 L190 80" stroke={t.ink} strokeWidth="5" strokeLinecap="round" />
  </>],
  [/heberg|dorto|\blit\b|nuit/, (t) => <>
    <path d="M96 116 L200 56 L304 116 V244 H96 Z" fill="#fff" /><path d="M78 124 L200 50 L322 124" stroke={AMBER} strokeWidth="16" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M124 160 V232 M124 214 H276 M276 188 V232" stroke={NAVY} strokeWidth="9" strokeLinecap="round" /><path d="M148 180 H252 a24 24 0 0 1 24 24 V212 H128 V196 Z" fill={FAR} /><rect x="132" y="176" width="44" height="22" rx="8" fill={AMBER} />
    <circle cx="200" cy="112" r="14" fill={t.sky} />
  </>],
  [/twister|tapis/, (t) => <>
    <path d="M104 104 H296 L344 252 H56 Z" fill="#fff" />
    {["#C8102E", AMBER, "#2F5F9E", "#3C8D5A"].map((c, i) => [0, 1, 2].map((k) => <ellipse key={`${i}${k}`} cx={200 + (i - 1.5) * (52 + k * 11)} cy={128 + k * 42} rx={17 + k * 3} ry={11 + k * 2.500} fill={c} />))}
  </>],
  [/domino/, (t) => <>
    {[[132, -14, [[0, -1.5], [-.6, .9], [.6, 2.1]]], [206, 8, [[-.6, -2.1], [.6, -.9], [0, 1.5]]], [282, 26, [[-.6, -2], [.6, -1], [-.6, 1], [.6, 2]]]].map(([x, r, p]) => (
      <g key={x as number} transform={`translate(${x} 170) rotate(${r})`}><rect x="-34" y="-68" width="68" height="136" rx="10" fill={t.ink === "#fff" ? "#fff" : NAVY} /><path d="M-24 0 H24" stroke={t.pop === "#fff" ? AMBER : t.pop} strokeWidth="4" />{(p as number[][]).map(([a, b]) => <circle key={`${a}${b}`} cx={a * 20} cy={b * 22} r="8" fill={t.ink === "#fff" ? NAVY : "#fff"} />)}</g>
    ))}
  </>],
  [/jenga/, (t) => <>
    {[0, 1, 2, 3, 4, 5].map((i) => <g key={i} transform={`translate(${200 + (i === 3 ? 16 : 0)} ${238 - i * 31})`}>{i % 2 ? <rect x="-66" y="-14" width="132" height="27" rx="4" fill={AMBER} stroke={t.near} strokeWidth="3" /> : [-1, 0, 1].map((k) => <rect key={k} x={k * 45 - 21} y="-14" width="42" height="27" rx="4" fill="#fff" stroke={t.near} strokeWidth="3" />)}</g>)}
  </>],
  [/dama|dame|x ?o\b|echec/, (t) => <>
    <path d="M112 92 H288 L332 246 H68 Z" fill="#fff" stroke={t.near} strokeWidth="6" strokeLinejoin="round" />
    <path d="M170.700 92 L156 246 M229.300 92 L244 246 M99 138 H301 M84 190 H316" stroke={NAVY} strokeWidth="6" />
    <path d="M124 104 L154 128 M156 104 L122 128 M178 150 L222 180 M222 150 L178 180" stroke={AMBER} strokeWidth="11" strokeLinecap="round" />
    <ellipse cx="270" cy="164" rx="21" ry="15" fill="none" stroke={NAVY} strokeWidth="10" /><ellipse cx="120" cy="218" rx="23" ry="15" fill="none" stroke={NAVY} strokeWidth="10" />
  </>],
  [/ecrou|robot|atelier|scien/, (t) => <>
    {[[158, 148, 62, t.pop], [264, 200, 44, t.ink]].map(([x, y, r, c]) => <path key={x as number} fillRule="evenodd" fill={c as string} d={`M${[0, 1, 2, 3, 4, 5].map((k) => `${(x as number) + (r as number) * Math.cos((k * Math.PI) / 3)} ${(y as number) + (r as number) * Math.sin((k * Math.PI) / 3)}`).join(" L")} Z M${(x as number) - (r as number) * .45} ${y} a${(r as number) * .45} ${(r as number) * .45} 0 1 0 ${(r as number) * .9} 0 a${(r as number) * .45} ${(r as number) * .45} 0 1 0 ${-(r as number) * .9} 0 Z`} />)}
  </>],
  [/ballon|quilibre|billard/, (t) => <>
    <path d="M92 214 L308 176" stroke={t.ink} strokeWidth="14" strokeLinecap="round" /><path d="M200 196 L234 254 H166 Z" fill={t.pop} />
    <circle cx="138" cy="164" r="38" fill="#fff" /><path d="M138 126 C120 146 120 182 138 202 M138 126 C156 146 156 182 138 202 M100 164 H176" stroke={NAVY} strokeWidth="5" fill="none" />
    <circle cx="272" cy="156" r="25" fill={AMBER} stroke={t.near} strokeWidth="4" />
  </>],
  [/anim|encadr|clown|anniv|fete|conf|semin/, (t) => <>
    <path d="M120 152 L238 94 V226 L120 178 Z" fill={AMBER} /><path d="M238 94 V226" stroke={DEEP} strokeWidth="14" strokeLinecap="round" /><rect x="94" y="146" width="34" height="38" rx="9" fill={t.ink} /><path d="M140 186 L152 230 H176 L166 194 Z" fill={t.ink} />
    <path d="M268 132 Q286 160 268 188 M294 112 Q324 160 294 208" stroke={t.pop === "#fff" ? "#fff" : t.ink} strokeWidth="9" fill="none" strokeLinecap="round" />
  </>],
  [/team|equipe|collectif|challenge|groupe/, (t) => <><Person x={122} c={t.pop} s={1.250} /><Person x={278} c={t.pop} s={1.250} /><Person x={200} c={t.ink === "#fff" ? "#fff" : AMBER === t.far ? "#fff" : t.ink} s={1.600} /></>],
  [/jeu|game|geant/, (t) => <>
    <Die x={150} y={186} r={-14} c="#fff" dot={NAVY} pips={[[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]} /><Die x={256} y={150} r={18} c={t.pop === "#fff" ? NAVY : t.pop} dot={t.pop === "#fff" ? "#fff" : NAVY} pips={[[-1, -1], [0, 0], [1, 1]]} />
  </>],
];

const Summit = (t: Tone) => <>
  <path d="M200 66 L316 246 H84 Z" fill={t.pop === "#fff" ? NAVY : t.pop} /><path d="M200 66 L240 128 L216 120 L200 142 L182 122 L161 127 Z" fill={t.pop === "#fff" ? AMBER : "#fff"} />
  <path d="M200 68 V30" stroke={t.ink} strokeWidth="6" strokeLinecap="round" /><path d="M203 30 L240 42 L203 55 Z" fill="#C8102E" />
</>;

export function ActivityArt({ title, category = "" }: { title: string; category?: string }) {
  const name = plain(title);
  const draw = (ART.find(([key]) => key.test(name)) ?? ART.find(([key]) => key.test(plain(category))))?.[1] ?? Summit;
  const sum = [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
  const tone = TONES[sum % TONES.length];
  return (
    <svg className="art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="300" fill={tone.sky} />
      <path d={sum % 2 ? "M0 210 L58 150 L96 186 L160 118 L236 196 L300 134 L400 214 V300 H0 Z" : "M0 190 L72 128 L140 200 L214 142 L262 180 L334 112 L400 178 V300 H0 Z"} fill={tone.far} opacity=".55" />
      <path d="M0 262 Q110 226 214 250 T400 240 V300 H0 Z" fill={tone.near} />
      {draw(tone)}
    </svg>
  );
}
