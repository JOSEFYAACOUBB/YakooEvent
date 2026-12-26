import { Part } from "../../lib/scroll";
import { Chechia, FlagParts } from "./tunisia";

const NAVY = "#1B2A4A", AMBER = "#F5A623";
export const SKIN = "#A9693C";

/** Randonneur, pieds posés à l'origine, environ 80 unités de haut. */
export function Hiker({ shirt, legs = NAVY, pack = NAVY, cheer = false, delay = 0, chechia = false, flag = false }: { chechia?: boolean; flag?: boolean; shirt: string; legs?: string; pack?: string; cheer?: boolean; delay?: number }) {
  const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const leg = <path d="M0 -34 L0 -2 L6 -2" stroke={legs} strokeWidth="8" {...line} />;
  return (
    <div className="part hop" style={{ animationDelay: `${-delay}s` }}>
      <Part className="leg leg-b" origin={[0, -34]} delay={delay}><g opacity=".8">{leg}</g></Part>
      <Part className="leg" origin={[0, -34]} delay={delay}>{leg}</Part>
      <Part>
        <g {...line}>
          <path d="M-11 -56 L-11 -42" stroke={pack} strokeWidth="13" />
          <path d="M1 -56 L0 -36" stroke={shirt} strokeWidth="14" />
          <circle cx="4" cy="-73" r="7.5" fill={SKIN} />
          {chechia ? <Chechia /> : <path d="M-5 -74 A9 9 0 0 1 13 -76 L17 -74 Z" fill={pack === NAVY ? AMBER : NAVY} />}
        </g>
      </Part>
      {flag && <FlagParts x={20} y={-30} height={92} scale={0.46} />}
      <Part className={cheer ? "wave" : ""} origin={[3, -57]}><path d={cheer ? "M3 -57 L14 -70 L18 -86" : "M3 -57 L11 -46 L20 -50"} stroke={shirt} strokeWidth="6" {...line} /></Part>
    </div>
  );
}
