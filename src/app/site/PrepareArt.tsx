import { AMBER, CREAM, FAR, MID, NAVY } from "./scenery";
import { Someone } from "./EventArt";
import { FlagPole } from "./tunisia";

const RED = "#C8102E";

/** Le sac prêt à partir : tapis roulé, gourde, casque et chaussures. */
export const Backpack = () => (
  <svg className="prep-art" viewBox="0 0 520 440" aria-hidden="true">
    <circle cx="262" cy="214" r="196" fill={CREAM} />
    <path d="M20 392 H500" stroke={NAVY} strokeWidth="6" strokeLinecap="round" />
    {/* tapis */}
    <rect x="150" y="64" width="220" height="56" rx="28" fill={RED} /><circle cx="342" cy="92" r="28" fill="#9E0C24" /><path d="M342 78 a14 14 0 1 0 14 14 a8 8 0 1 0 -9 8" fill="none" stroke={CREAM} strokeWidth="4" strokeLinecap="round" />
    <path d="M194 62 V122 M300 62 V122" stroke={NAVY} strokeWidth="9" />
    {/* sac */}
    <path d="M226 124 V104 Q226 88 260 88 T294 104 V124" fill="none" stroke={NAVY} strokeWidth="11" />
    <path d="M136 206 Q136 116 220 116 H300 Q384 116 384 206 V364 Q384 392 356 392 H164 Q136 392 136 364 Z" fill={NAVY} />
    <path d="M136 206 Q136 116 220 116 H300 Q384 116 384 206 V218 Q260 262 136 218 Z" fill={MID} />
    <path d="M206 170 V266 M314 170 V266" stroke={CREAM} strokeWidth="11" strokeLinecap="round" /><rect x="192" y="238" width="28" height="22" rx="4" fill={AMBER} /><rect x="300" y="238" width="28" height="22" rx="4" fill={AMBER} />
    <path d="M176 290 H344 V360 Q344 372 332 372 H188 Q176 372 176 360 Z" fill={MID} /><path d="M176 304 H344" stroke={CREAM} strokeWidth="4" strokeDasharray="10 8" />
    <g transform="translate(243 318)"><rect width="42" height="28" rx="2" fill={RED} /><circle cx="21" cy="14" r="9.500" fill="#fff" /><circle cx="21.500" cy="14" r="6.500" fill={RED} /><circle cx="23.500" cy="14" r="5.300" fill="#fff" /><path d="M21 14 L26.500 12.200 L23.200 16.900 V11.100 L26.500 15.800 Z" fill={RED} /></g>
    {/* gourde */}
    <path d="M404 262 H448 Q456 274 456 290 V378 Q456 392 442 392 H410 Q396 392 396 378 V290 Q396 274 404 262 Z" fill={FAR} /><rect x="406" y="236" width="40" height="26" rx="5" fill={NAVY} /><path d="M396 310 H456 V338 H396 Z" fill="#fff" />
    {/* casque */}
    <path d="M22 356 Q22 296 78 296 T134 356 Z" fill="#fff" stroke={NAVY} strokeWidth="6" /><path d="M16 356 H142" stroke={NAVY} strokeWidth="10" strokeLinecap="round" /><path d="M58 302 Q50 326 52 352 M98 302 Q106 326 104 352" fill="none" stroke={AMBER} strokeWidth="8" /><path d="M36 360 Q48 390 78 390 T120 360" fill="none" stroke={NAVY} strokeWidth="5" />
  </svg>
);

/** Où en est la demande : au camp, en chemin ou au sommet. */
export function SummitPath({ stage }: { stage: 1 | 2 | 0 }) {
  const trail = "M70 262 C150 250 178 226 236 222 S330 190 372 150 S440 104 472 78";
  return (
    <svg className="track-art" viewBox="0 0 600 300" aria-hidden="true">
      <rect width="600" height="300" fill={AMBER} /><circle cx="150" cy="96" r="54" fill={CREAM} />
      <path d="M0 216 L70 150 L128 196 L214 110 L300 190 L360 140 L470 76 L540 140 L600 104 V300 H0 Z" fill={FAR} />
      <path d="M0 274 L110 246 L230 226 L330 186 L420 112 L476 76 L522 128 L600 196 V300 H0 Z" fill={MID} /><path d="M476 76 L522 128 L600 196 V300 H470 L500 180 Z" fill="#2A3A60" />
      <path d={trail} fill="none" stroke={CREAM} strokeWidth="5" strokeDasharray="2 13" strokeLinecap="round" opacity={stage ? 1 : .4} />
      {stage > 0 && <path d={trail} pathLength="100" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeDasharray={`${stage === 2 ? 100 : 42} 100`} />}
      <path d="M36 268 L70 214 L104 268 Z" fill={CREAM} /><path d="M70 214 L82 268 H58 Z" fill={NAVY} />
      <g transform="translate(478 80)"><FlagPole height={62} scale={0.42} /></g>
      {stage > 0 && (stage === 2 ? <Someone x={448} y={97} s={.62} shirt="#fff" arms="M3 -56 L20 -78 M1 -55 L-14 -76" /> : <Someone x={238} y={222} s={.62} shirt="#fff" step={10} arms="M3 -56 L18 -44 M1 -55 L-12 -42" />)}
    </svg>
  );
}
