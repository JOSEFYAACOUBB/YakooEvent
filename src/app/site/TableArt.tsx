/** La grande table : le groupe mange ensemble, nappe en fouta jusqu'à la section suivante. */
const NAVY = "#1B2A4A", MID = "#3B4C74", AMBER = "#F5A623", CREAM = "#FFE9BF", RED = "#C8102E", CLAY = "#B5562B", GREEN = "#4E7A3A", LEAF = "#6F9A4A", HAIR = "#2A1C17";
const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
/** Bord de la table. */
const T = 292;

type Look = "cap" | "short" | "long" | "veil" | "helmet" | "chechia" | "curly";
function Guest({ x, shirt, look, skin = "#A9693C", color = HAIR, arms, h = 0, tilt = 0 }: { x: number; shirt: string; look: Look; skin?: string; color?: string; arms: string; h?: number; tilt?: number }) {
  return (
    <g transform={`translate(${x} ${T + 6 - h})`} {...line}>
      {look === "long" && <path d="M-25 -96 Q-30 -56 -26 -46 H26 Q30 -56 25 -96 Z" fill={color} />}
      <path d={`M-30 ${h + 8} V-36 Q-30 -62 -8 -62 H8 Q30 -62 30 -36 V${h + 8} Z`} fill={shirt} />
      <g transform={`rotate(${tilt} 0 -62)`}>
        <path d="M0 -78 V-60" stroke={skin} strokeWidth="15" />
        {look === "veil" && <path d="M0 -127 C-31 -127 -27 -88 -33 -54 Q0 -40 33 -54 C27 -88 31 -127 0 -127 Z" fill={color} />}
        <ellipse cx="0" cy="-97" rx={look === "veil" ? 15 : 20} ry={look === "veil" ? 18 : 22} fill={skin} />
        {look === "short" && <path d="M-22 -94 Q-26 -124 2 -123 Q26 -122 22 -96 Q18 -108 6 -109 Q-12 -110 -22 -94 Z" fill={color} />}
        {look === "curly" && <path d="M-21 -92 a11 11 0 0 1 -4 -18 a13 13 0 0 1 14 -15 a14 14 0 0 1 22 0 a13 13 0 0 1 14 15 a11 11 0 0 1 -4 18 Q18 -106 0 -106 Q-18 -106 -21 -92 Z" fill={color} />}
        {look === "long" && <path d="M-23 -92 Q-25 -122 2 -122 Q26 -121 23 -92 Q14 -100 8 -110 Q-6 -98 -23 -92 Z" fill={color} />}
        {look === "cap" && <path d="M-22 -101 A22 22 0 0 1 22 -103 L38 -99 Q38 -95 32 -95 H-22 Z" fill={color} />}
        {look === "chechia" && <><path d="M-21 -98 Q-20 -112 -17 -112 H17 Q20 -112 21 -98 Q0 -106 -21 -98 Z" fill={HAIR} /><path d="M-19 -107 L-16 -131 Q0 -136 16 -131 L19 -107 Q0 -113 -19 -107 Z" fill={RED} /><path d="M8 -132 Q20 -130 21 -114" stroke={NAVY} strokeWidth="3" /></>}
        {look === "helmet" && <><path d="M-24 -99 A24 25 0 0 1 24 -99 Z" fill={color} /><path d="M-9 -122 V-100 M9 -122 V-100" stroke={NAVY} strokeWidth="3" opacity=".35" /><path d="M-19 -99 Q-17 -78 0 -75 Q17 -78 19 -99" stroke={NAVY} strokeWidth="2.5" /></>}
      </g>
      <path d={arms} stroke={shirt} strokeWidth="15" />
      {[...arms.matchAll(/(-?[\d.]+) (-?[\d.]+)(?= M|$)/g)].map((m) => <circle key={m[0]} cx={m[1]} cy={m[2]} r="8" fill={skin} />)}
    </g>
  );
}
const Steam = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`} stroke="#fff" strokeWidth="5" {...line}>{[-16, 0, 16].map((d, i) => <path key={d} className="steam" style={{ animationDelay: `${i * -0.9}s` }} d={`M${d} 0 q-8 -10 0 -20 t0 -20`} />)}</g>;
const Glass = ({ x, y = T + 12, tea = "#C9802B" }: { x: number; y?: number; tea?: string }) => <g transform={`translate(${x} ${y})`}><path d="M-8 -26 H8 L6 0 H-6 Z" fill="#fff" opacity=".75" /><path d="M-7.300 -17 H7.300 L6 0 H-6 Z" fill={tea} /><path d="M-1 -20 q-6 -8 1 -11 q7 4 0 11" fill={LEAF} /></g>;
const Bread = ({ x, y = T + 14 }: { x: number; y?: number }) => <g transform={`translate(${x} ${y})`}><ellipse cx="0" cy="-7" rx="31" ry="10" fill="#C9802B" /><ellipse cx="0" cy="-11" rx="31" ry="10" fill="#E9B25C" />{[-15, -4, 8, 17].map((d, i) => <ellipse key={d} cx={d} cy={-12 + (i % 2) * 3} rx="4" ry="1.800" fill="#A8651D" />)}</g>;
const Plate = ({ x, children }: { x: number; children?: React.ReactNode }) => <g transform={`translate(${x} ${T + 15})`}><ellipse rx="36" ry="9" cy="-2" fill="#C9D0DF" /><ellipse rx="36" ry="9" cy="-5" fill="#fff" />{children}</g>;
const Brik = ({ x, y, r = 0 }: { x: number; y: number; r?: number }) => <g transform={`translate(${x} ${y}) rotate(${r})`}><path d="M-19 0 L0 -23 L19 0 Q0 6 -19 0 Z" fill="#E9A23A" /><path d="M-10 -5 L0 -17 L9 -6" stroke="#C97F10" strokeWidth="2.500" {...line} /></g>;

/** Plat de couscous dans sa terre cuite. */
const Couscous = ({ x }: { x: number }) => (
  <g transform={`translate(${x} ${T + 12})`}>
    <path d="M-88 -30 H88 Q74 0 34 4 H-34 Q-74 0 -88 -30 Z" fill={CLAY} /><path d="M-70 -14 l10 8 l10 -8 l10 8 l10 -8 l10 8 l10 -8 l10 8 l10 -8 l10 8 l10 -8 l10 8 l10 -8" stroke={CREAM} strokeWidth="3" {...line} />
    <path d="M-80 -31 Q-50 -76 0 -80 Q50 -76 80 -31 Z" fill="#F2BE4B" /><ellipse cx="0" cy="-30" rx="88" ry="8" fill="#9C4621" /><path d="M-80 -32 Q-50 -76 0 -80 Q50 -76 80 -32 Q0 -22 -80 -32 Z" fill="#F2BE4B" />
    <g {...line} strokeWidth="11"><path d="M-46 -44 L-24 -62" stroke="#E4692A" /><path d="M20 -70 L40 -50" stroke="#E4692A" /><path d="M-10 -40 Q8 -34 26 -40" stroke={LEAF} strokeWidth="9" /><path d="M-14 -72 Q2 -58 14 -46" stroke={GREEN} strokeWidth="7" /></g>
    {[[-58, -38], [-30, -40], [-4, -56], [46, -38], [60, -42], [6, -72], [-20, -52]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="4.500" fill={CREAM} />)}
  </g>
);
const Teapot = ({ x }: { x: number }) => <g transform={`translate(${x} ${T + 14})`}><path d="M24 -30 Q48 -36 50 -58" stroke="#9FABC2" strokeWidth="7" {...line} /><path d="M-24 -44 Q-50 -42 -40 -18 Q-34 -8 -22 -10" stroke="#9FABC2" strokeWidth="6" {...line} /><path d="M-26 -34 Q-26 -58 0 -58 Q26 -58 26 -34 Q28 -6 14 0 H-14 Q-28 -6 -26 -34 Z" fill="#C9D0DF" /><path d="M-15 -56 Q0 -76 15 -56 Z" fill="#9FABC2" /><circle cx="0" cy="-70" r="5" fill={AMBER} /><path d="M-18 -30 H18" stroke={AMBER} strokeWidth="4" {...line} /></g>;
const Salad = ({ x }: { x: number }) => <g transform={`translate(${x} ${T + 13})`}><path d="M-46 -22 Q-36 -44 -18 -36 Q-4 -52 10 -38 Q32 -46 46 -22 Z" fill={LEAF} /><circle cx="-22" cy="-30" r="8" fill={RED} /><circle cx="14" cy="-32" r="8" fill={RED} /><circle cx="-3" cy="-33" r="5" fill="#fff" /><ellipse cx="29" cy="-28" rx="6" ry="4.500" fill={NAVY} /><path d="M-48 -24 H48 Q40 2 16 3 H-16 Q-40 2 -48 -24 Z" fill={MID} /><path d="M-40 -14 H40" stroke={AMBER} strokeWidth="4" {...line} /></g>;
const Melon = ({ x, r = 0 }: { x: number; r?: number }) => <g transform={`translate(${x} ${T + 8}) rotate(${r})`}><path d="M-34 -30 A34 34 0 0 0 34 -30 Z" fill={GREEN} /><path d="M-28 -30 A28 28 0 0 0 28 -30 Z" fill="#fff" /><path d="M-25 -30 A25 25 0 0 0 25 -30 Z" fill="#E2404D" />{[[-11, -22], [0, -16], [11, -22]].map(([a, b]) => <ellipse key={a} cx={a} cy={b} rx="1.800" ry="3" fill={HAIR} />)}</g>;
const Helmet = ({ x, fill }: { x: number; fill: string }) => <g transform={`translate(${x} ${T + 12})`}><path d="M-32 -6 A32 32 0 0 1 32 -6 Z" fill={fill} /><path d="M-12 -34 V-8 M12 -34 V-8" stroke={NAVY} strokeWidth="4" opacity=".3" {...line} /><path d="M-36 -5 H36" stroke={NAVY} strokeWidth="5" {...line} /></g>;

/** Couscous, pain et thé : l'image de la page « La carte des repas ». */
export const MealArt = () => (
  <svg className="prep-art" viewBox="560 150 400 170" aria-hidden="true">
    <ellipse cx="760" cy="306" rx="196" ry="11" fill={NAVY} opacity=".14" />
    <Couscous x={724} /><Steam x={690} y={214} /><Steam x={752} y={214} /><Teapot x={882} /><Glass x={824} y={T + 18} /><Bread x={620} y={T + 18} />
  </svg>
);

export function TableArt() {
  const flags = Array.from({ length: 21 }, (_, i) => { const x = -10 + i * 73, u = ((x + 10) % 730) / 730; return [x, 22 + 200 * u * (1 - u), (1 - 2 * u) * 14] as const; });
  return (
    <svg className="feast" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {/* colline, oliviers et guirlande */}
      <path d="M0 214 Q180 150 420 190 T860 176 T1220 186 T1440 150 V330 H0 Z" fill="#F9D28C" /><path d="M0 262 Q300 214 720 248 T1440 224 V330 H0 Z" fill="#F3BE62" />
      {[[70, 236, 1], [1376, 226, 1.150]].map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 60 Q-8 20 6 -20 M2 10 Q20 -8 30 -30 M0 0 Q-20 -20 -30 -36" stroke="#8A5A33" strokeWidth="14" {...line} /><path d="M-78 -40 q-8 -36 28 -42 q12 -34 50 -26 q36 -14 52 20 q36 8 26 44 q-18 26 -52 14 q-26 18 -52 2 q-36 14 -52 -12 Z" fill={GREEN} /><path d="M-54 -58 q20 -22 44 -10 M8 -74 q22 -12 40 6" stroke={LEAF} strokeWidth="9" {...line} /></g>)}
      <path d="M-10 22 Q355 122 720 22 Q1085 122 1450 22" stroke={NAVY} strokeWidth="3" {...line} />
      {flags.map(([x, y, r], i) => <path key={x} transform={`translate(${x} ${y}) rotate(${r})`} d="M-15 0 H15 L0 30 Z" fill={[RED, "#fff", NAVY, AMBER][i % 4]} />)}

      <Guest x={176} shirt="#fff" look="curly" skin="#C68A5B" tilt={6} arms="M-24 -46 L-42 -16 L-20 0 M24 -46 L44 -20 L62 -2" />
      <Guest x={312} shirt={NAVY} look="cap" color={AMBER} tilt={-4} arms="M-24 -46 L-40 -14 L-14 -2 M24 -46 L40 -14 L14 -2" />
      <Guest x={446} shirt={RED} look="veil" color="#fff" skin="#D7A273" tilt={5} arms="M-24 -46 L-42 -18 L-22 0 M24 -46 L46 -62 L56 -92" />
      <Guest x={574} shirt="#fff" look="helmet" color={AMBER} skin="#8C5430" tilt={-5} arms="M-24 -46 L-46 -64 L-52 -92 M24 -46 L42 -18 L24 0" />
      {/* le guide apporte le plat */}
      <Guest x={724} h={44} shirt={NAVY} look="chechia" arms="M-26 -44 L-66 -26 L-78 8 M26 -44 L66 -26 L78 8" />
      <Guest x={872} shirt={MID} look="long" skin="#D7A273" tilt={-6} arms="M-24 -46 L-42 -18 L-26 0 M24 -46 L44 -20 L30 0" />
      <Guest x={1000} shirt="#fff" look="short" skin="#A9693C" tilt={6} arms="M-24 -46 L-40 -16 L-16 -2 M24 -46 L46 -64 L52 -92" />
      <Guest x={1130} shirt={RED} look="cap" color={NAVY} skin="#C68A5B" tilt={-5} arms="M-24 -46 L-46 -64 L-54 -92 M24 -46 L42 -18 L24 0" />
      <Guest x={1264} shirt={NAVY} look="long" color="#5A3320" skin="#C68A5B" tilt={-3} arms="M-24 -46 L-42 -16 L-20 0 M24 -46 L42 -16 L20 0" />
      {/* on trinque */}
      <g className="cheers"><Glass x={504} y={214} /><Glass x={521} y={214} /></g><g className="cheers"><Glass x={1054} y={214} /><Glass x={1074} y={214} /></g>

      {/* nappe : une fouta rayée, franges au-dessus de la section suivante */}
      <path d={`M-10 ${T} H1450 V384 H-10 Z`} fill="#fff" /><path d={`M-10 ${T} H1450 V${T + 22} H-10 Z`} fill="#EEF1F6" />
      <path d="M-10 334 H1450 M-10 368 H1450" stroke={NAVY} strokeWidth="7" /><path d="M-10 351 H1450" stroke={AMBER} strokeWidth="12" />
      <path d={Array.from({ length: 61 }, (_, i) => `M${i * 24} 384 l-5 24 M${i * 24} 384 v26 M${i * 24} 384 l5 24`).join(" ")} stroke="#C9D0DF" strokeWidth="3.500" {...line} /><path d={Array.from({ length: 61 }, (_, i) => `M${i * 24 - 4} 391 h8`).join(" ")} stroke={NAVY} strokeWidth="4" {...line} />

      <Helmet x={56} fill={RED} /><Melon x={132} r={-6} /><Bread x={232} /><Plate x={312}><Brik x={-12} y={-6} /><Brik x={12} y={-5} r={6} /></Plate><Salad x={418} /><Glass x={486} /><Bread x={556} />
      <Couscous x={724} /><Steam x={640} y={262} /><Steam x={808} y={262} />
      <Plate x={866}><Brik x={-12} y={-6} r={-4} /><Brik x={13} y={-5} /></Plate><Teapot x={950} /><Glass x={1018} /><Melon x={1082} r={5} /><Bread x={1158} /><Salad x={1258} /><Helmet x={1366} fill={AMBER} />
    </svg>
  );
}
