import { AMBER, CREAM, FAR, MID, NAVY } from "./scenery";

const DEEP = "#C97F10", RED = "#C8102E", SKIN = "#A9693C", NIGHT = "#142039";
const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Personnage du site, pieds à l'origine. `arms` : trajet des deux bras. */
export function Someone({ x, y, s = 1, flip, shirt, legs = NAVY, cap = AMBER, step = 7, arms }: { x: number; y: number; s?: number; flip?: boolean; shirt: string; legs?: string; cap?: string; step?: number; arms: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} {...line}>
      <path d={`M0 -34 L${-step} 0 h5 M1 -34 L${step} 0 h5`} stroke={legs} strokeWidth="8" />
      <path d="M1 -57 V-37" stroke={shirt} strokeWidth="16" /><path d={arms} stroke={shirt} strokeWidth="6.5" />
      <circle cx="3" cy="-75" r="8.5" fill={SKIN} /><path d="M-7 -76 A10 10 0 0 1 13 -78 L18 -76 Z" fill={cap} />
    </g>
  );
}
const Pine = ({ x, y, s = 1, fill = NAVY }: { x: number; y: number; s?: number; fill?: string }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -92 L18 -58 H10 L26 -32 H16 L34 0 H4 V12 H-4 V0 H-34 L-16 -32 H-26 L-10 -58 H-18 Z" fill={fill} />
);

/** Une cordée qui s'entraide jusqu'au sommet. */
const Team = <>
  <rect width="400" height="300" fill="#FFC45C" /><circle cx="118" cy="104" r="52" fill={CREAM} />
  <path d="M0 214 L64 150 L112 196 L186 112 L262 190 L330 136 L400 186 V300 H0 Z" fill="#E9A23A" opacity=".7" />
  <path d="M0 300 V276 L70 258 L128 226 L172 218 L222 178 L270 168 L312 128 L352 122 L400 146 V300 Z" fill={MID} />
  <path d="M352 122 L400 146 V300 H300 L330 214 Z" fill="#2A3A60" />
  <path d="M112 196 Q150 206 164 176 M210 146 Q236 152 258 128" stroke={CREAM} strokeWidth="3" {...line} />
  <Someone x={92} y={246} shirt="#fff" cap={NAVY} arms="M3 -56 L16 -48 L28 -56 M1 -55 L-10 -42" />
  <Someone x={192} y={204} shirt={RED} cap={NAVY} arms="M3 -56 L22 -66 L38 -68 M1 -55 L-12 -44 L-20 -48" />
  <Someone x={284} y={157} flip shirt="#fff" step={10} arms="M3 -54 L22 -40 L42 -32 M1 -55 L-8 -40" />
  <path d="M348 124 V44" stroke={CREAM} strokeWidth="5" strokeLinecap="round" /><path d="M350 46 Q364 38 376 46 T398 44 V74 Q388 80 376 74 T350 76 Z" fill={RED} />
</>;

/** Un goûter d'anniversaire sous les arbres. */
const Birthday = <>
  <rect width="400" height="300" fill={CREAM} /><path d="M0 196 Q100 156 210 184 T400 168 V300 H0 Z" fill="#F3C877" />
  <Pine x={30} y={226} s={1.5} fill={FAR} /><Pine x={376} y={226} s={1.7} fill={FAR} /><path d="M0 238 Q200 214 400 238 V300 H0 Z" fill={AMBER} />
  <path d="M-4 40 Q100 98 200 62 T404 34" stroke={NAVY} strokeWidth="3" {...line} />
  {[[22, 53, 12], [66, 68, 6], [112, 73, -4], [158, 70, -12], [204, 60, -14], [250, 48, -12], [296, 41, -6], [342, 38, -4]].map(([x, y, r], i) => <path key={x} transform={`translate(${x} ${y}) rotate(${r})`} d="M-15 0 H15 L0 30 Z" fill={[NAVY, RED, "#fff", MID][i % 4]} />)}
  <path d="M84 236 Q76 196 92 168 M84 236 Q100 200 122 176 M84 236 Q64 206 58 186" stroke={NAVY} strokeWidth="2.5" {...line} />
  {[[92, 140, NAVY], [126, 150, RED], [54, 160, "#fff"]].map(([x, y, c]) => <g key={x as number}><ellipse cx={x as number} cy={y as number} rx="21" ry="26" fill={c as string} /><path d={`M${(x as number) - 10} ${(y as number) - 6} q2 -10 9 -12`} stroke={c === "#fff" ? CREAM : "#fff"} strokeWidth="4" opacity=".7" {...line} /></g>)}
  <path d="M136 214 H312 L304 232 H144 Z" fill="#fff" /><path d="M150 232 V272 M298 232 V272" stroke={NAVY} strokeWidth="8" strokeLinecap="round" /><path d="M136 214 H312 V221 H136 Z" fill={NAVY} />
  <rect x="180" y="176" width="88" height="38" rx="5" fill={DEEP} /><rect x="196" y="146" width="56" height="32" rx="5" fill="#fff" />
  <path d="M180 186 q11 13 22 0 q11 13 22 0 q11 13 22 0 q11 13 22 0 V176 H180 Z" fill="#fff" /><path d="M196 156 q9.300 11 18.600 0 q9.300 11 18.600 0 q9.300 11 18.800 0 V146 H196 Z" fill={RED} />
  {[208, 224, 240].map((x) => <g key={x}><path d={`M${x} 146 v-15`} stroke={NAVY} strokeWidth="4.500" /><path d={`M${x} 128 q-6 -6 0 -15 q6 9 0 15 Z`} fill={AMBER} /></g>)}
  <rect x="322" y="224" width="52" height="42" rx="3" fill={NAVY} /><path d="M348 224 V266 M322 240 H374" stroke={CREAM} strokeWidth="6" /><path d="M348 224 Q328 200 334 218 Q340 224 348 224 Q368 200 362 218 Q356 224 348 224" stroke={CREAM} strokeWidth="5" {...line} />
</>;

/** Le bus de l'école arrive au parc. */
const School = <>
  <rect width="400" height="300" fill="#DDE2EC" /><circle cx="326" cy="70" r="34" fill={AMBER} />
  <path d="M0 178 L58 120 L104 164 L178 88 L254 168 L306 126 L400 190 V300 H0 Z" fill="#B9C2D6" />
  {[[18, 1.200], [66, .9], [352, 1.100], [392, 1.400]].map(([x, s]) => <Pine key={x} x={x} y={222} s={s} fill={FAR} />)}
  <path d="M0 218 H400 V300 H0 Z" fill={MID} /><path d="M10 276 H62 M96 276 H148 M182 276 H234 M268 276 H320 M354 276 H400" stroke={AMBER} strokeWidth="5" strokeLinecap="round" />
  <path d="M62 116 Q62 100 78 100 H292 Q306 100 311 114 L322 162 Q344 164 348 184 V236 H62 Z" fill={AMBER} /><path d="M62 206 H348 V218 H62 Z" fill={NAVY} /><path d="M62 236 H348 V228 H62 Z" fill={DEEP} />
  {[78, 130, 182].map((x) => <rect key={x} x={x} y="118" width="42" height="46" rx="5" fill="#fff" />)}
  {[[99, RED], [151, NAVY], [203, MID]].map(([x, c]) => <g key={x as number}><path d={`M${(x as number) - 13} 164 q0 -15 13 -15 q13 0 13 15 Z`} fill={c as string} /><circle cx={x as number} cy="141" r="8.500" fill={SKIN} /><path d={`M${(x as number) - 9} 140 a9 9 0 0 1 18 0 Z`} fill={NIGHT} /></g>)}
  <path d="M214 152 L222 134" stroke={MID} strokeWidth="5" strokeLinecap="round" />
  <rect x="236" y="118" width="32" height="88" rx="4" fill={CREAM} /><path d="M252 118 V206" stroke={DEEP} strokeWidth="3" /><path d="M278 118 H296 Q300 118 302 124 L311 162 H278 Z" fill="#fff" />
  <circle cx="341" cy="196" r="6" fill="#fff" />
  {[118, 296].map((x) => <g key={x}><circle cx={x} cy="238" r="24" fill={NIGHT} /><circle cx={x} cy="238" r="10" fill="#fff" /></g>)}
  <path d="M96 100 V90 H214 V100" stroke={NAVY} strokeWidth="5" {...line} /><rect x="106" y="78" width="44" height="20" rx="4" fill={RED} /><rect x="156" y="82" width="42" height="16" rx="4" fill={MID} />
</>;

/** Une soirée sur mesure : grande tente et guirlandes. */
const Custom = <>
  <rect width="400" height="300" fill={MID} /><circle cx="330" cy="62" r="26" fill={CREAM} />
  {[[40, 40], [88, 22], [150, 46], [206, 20], [262, 38], [372, 112], [24, 96]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.500" fill="#fff" />)}
  <path d="M0 200 L70 132 L130 184 L206 110 L286 186 L344 142 L400 188 V300 H0 Z" fill="#2A3A60" /><Pine x={26} y={236} s={1.500} fill={NIGHT} /><Pine x={380} y={236} s={1.500} fill={NIGHT} />
  <path d="M0 234 Q200 216 400 234 V300 H0 Z" fill={NIGHT} />
  <path d="M94 142 H306 V238 H94 Z" fill="#FFD588" /><path d="M94 142 L94 238 L122 238 Q126 178 160 142 Z M306 142 V238 H278 Q274 178 240 142 Z" fill="#fff" />
  <path d="M200 66 L326 142 Q311 158 295 142 Q279 158 263 142 Q247 158 231 142 Q215 158 200 142 Q185 158 169 142 Q153 158 137 142 Q121 158 105 142 Q89 158 74 142 Z" fill={AMBER} />
  <path d="M200 66 L231 142 Q215 158 200 142 Q185 158 169 142 Z M200 66 L295 142 Q279 158 263 142 Z M200 66 L105 142 Q121 158 137 142 Z" fill="#fff" />
  <path d="M200 66 V42" stroke={NIGHT} strokeWidth="5" strokeLinecap="round" /><path d="M202 42 L230 51 L202 61 Z" fill={RED} />
  <path d="M146 208 H254 V215 H146 Z" fill={NAVY} /><path d="M158 215 V240 M242 215 V240" stroke={NAVY} strokeWidth="6" />
  <path d="M172 208 v-13 M200 208 v-19 M228 208 v-13" stroke={DEEP} strokeWidth="5" strokeLinecap="round" /><circle cx="172" cy="191" r="5" fill="#fff" /><circle cx="200" cy="184" r="6" fill="#fff" /><circle cx="228" cy="191" r="5" fill="#fff" />
  <path d="M26 122 Q52 156 74 142 M326 142 Q352 156 378 118" stroke={CREAM} strokeWidth="2.500" {...line} />
  {[[36, 133], [50, 144], [64, 147], [338, 147], [352, 145], [366, 134]].map(([x, y]) => <circle key={x} cx={x} cy={y + 5} r="5" fill={AMBER} />)}
</>;

const ART = { team: Team, birthday: Birthday, school: School, custom: Custom };
export const EventArt = ({ kind }: { kind: keyof typeof ART }) => <svg className="art" viewBox="0 0 400 300" aria-hidden="true">{ART[kind]}</svg>;
