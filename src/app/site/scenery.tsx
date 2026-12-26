import { useEffect, useRef, useState } from "react";
import { Caravan, FlagParts, Ksar, SidiBouSaid } from "./tunisia";
import { Actor, Move, Part, Stage, useScene, useMotion, usePageTrack } from "../../lib/scroll";

/* Décors dessinés en SVG, dans les couleurs de la marque. */
export const NAVY = "#1B2A4A", MID = "#3B4C74", FAR = "#6C7BA0", AMBER = "#F5A623", CREAM = "#FFE9BF";

// Hasard reproductible : le paysage est le même à chaque visite
export function random(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

/** Crête de montagne anguleuse, de gauche à droite, fermée en bas. */
export function ridge(seed: number, top: number, amp: number, peaks: number, h: number) {
  const r = random(seed), step = 1480 / (peaks * 2);
  const pts: [number, number][] = [];
  for (let i = 0; i <= peaks * 2; i++) {
    const x = -20 + i * step + (r() - 0.5) * step * 0.5;
    pts.push([x, top + (i % 2 ? amp * r() * 0.35 : amp * (0.65 + r() * 0.35))]);
  }
  let d = `M-40 ${h} L-40 ${pts[0][1].toFixed(0)}`;
  pts.forEach(([x, y], i) => {
    if (i) {
      const [px, py] = pts[i - 1];
      for (const t of [0.35, 0.68]) d += ` L${(px + (x - px) * t).toFixed(0)} ${(py + (y - py) * t + (r() - 0.5) * amp * 0.16).toFixed(0)}`;
    }
    d += ` L${x.toFixed(0)} ${y.toFixed(0)}`;
  });
  return `${d} L1500 ${h} Z`;
}

/** Lisière de pins. */
export function pines(seed: number, base: number, min: number, max: number, gap: number, h: number) {
  const r = random(seed);
  let d = `M-40 ${h} L-40 ${base} L1500 ${base} L1500 ${h} Z`;
  for (let x = -30; x < 1480; x += gap * (0.5 + r())) {
    const t = min + r() * (max - min), w = t * (0.2 + r() * 0.06), y = base + 10, top = y - t;
    d += ` M${x.toFixed(1)} ${top.toFixed(1)}`;
    const right: string[] = [], left: string[] = [];
    for (let k = 1; k <= 5; k++) {
      const yy = top + (t * k) / 5, ww = w * (0.25 + 0.75 * (k / 5));
      right.push(`L${(x + ww).toFixed(1)} ${yy.toFixed(1)} L${(x + ww * 0.5).toFixed(1)} ${(yy - t * 0.03).toFixed(1)}`);
      left.unshift(`L${(x - ww * 0.5).toFixed(1)} ${(yy - t * 0.03).toFixed(1)} L${(x - ww).toFixed(1)} ${yy.toFixed(1)}`);
    }
    d += ` ${right.join(" ")} L${x + 2} ${y} L${x - 2} ${y} ${left.join(" ")} Z`;
  }
  return d;
}

function wave(y: number, amp: number, len: number, h: number) {
  let d = `M-200 ${h + 20} L-200 ${y}`;
  for (let x = -200; x < 1660; x += len) d += ` q${len / 4} ${-amp} ${len / 2} 0 t${len / 2} 0`;
  return `${d} L1700 ${h + 20} Z`;
}

const HERO = { far: ridge(11, 20, 190, 6, 520), mid: ridge(29, 130, 190, 5, 520), hill: ridge(53, 270, 110, 4, 520), trees: pines(7, 470, 50, 125, 26, 520) };
// Sommet central, visible aussi sur téléphone : on y plante le drapeau
const SUMMIT = [...HERO.mid.matchAll(/L(-?\d+) (-?\d+)/g)].map((m) => [+m[1], +m[2]]).filter(([x]) => x > 560 && x < 880).reduce((a, b) => (b[1] < a[1] ? b : a));
const FOREST = { back: pines(17, 190, 70, 150, 26, 240), front: pines(41, 214, 60, 130, 34, 240) };
const NIGHT = { ridge: ridge(71, 60, 130, 6, 420), back: pines(23, 330, 70, 150, 30, 420), front: pines(83, 392, 40, 90, 60, 420) };
const STARS = (() => { const r = random(5); return Array.from({ length: 70 }, () => [r() * 1440, r() * 230, 0.8 + r() * 1.6, r() * 4]); })();

export const Svg = ({ h, children, className = "" }: { h: number; children: React.ReactNode; className?: string }) => (
  <svg className={`scene-svg ${className}`} viewBox={`0 0 1440 ${h}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">{children}</svg>
);

/** Personne suspendue à la poulie d'une tyrolienne. */
export function Rider({ legs = NAVY, halo = false }: { legs?: string; halo?: boolean }) {
  const back = <path d="M41 53 L30 34 L46 17" strokeWidth="7" />;
  const leg = <><path d="M46 90 L72 90 L78 113" strokeWidth="10" /><path d="M47 88 L76 80 L88 102" strokeWidth="10" /></>;
  const shoes = <path d="M88 103 L96 101 M78 114 L87 113" strokeWidth="9" />;
  const torso = <path d="M43 52 L38 78 Q38 90 50 89" strokeWidth="15" />;
  const arm = <path d="M43 52 L58 38 L54 16" strokeWidth="7" />;
  return (
    <svg viewBox="0 0 110 124" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" overflow="visible">
      {halo && <g stroke="#fff" className="halo">{back}{leg}{shoes}{torso}{arm}<circle cx="47" cy="36" r="6" /></g>}
      <path d="M50 10 L47 70" stroke={legs} strokeWidth="2.5" />
      <g stroke="#D98A0C">{back}</g>
      <g stroke={legs}>{leg}</g>
      <g stroke={AMBER}>{shoes}{torso}</g>
      <path d="M36 76 L54 82 M42 58 L46 84" stroke={NAVY} strokeWidth="4" />
      <g stroke={AMBER}>{arm}</g>
      <circle cx="48" cy="40" r="8" fill="#A9693C" />
      <path d="M37 38 A11 11 0 0 1 59 36 L62 39 Z" fill={halo || legs === NAVY ? NAVY : "#fff"} />
      <rect x="37" y="4" width="26" height="8" rx="4" fill={NAVY} />
      <circle cx="43" cy="5" r="4.5" fill="#fff" stroke={NAVY} strokeWidth="2.5" />
      <circle cx="57" cy="5" r="4.5" fill="#fff" stroke={NAVY} strokeWidth="2.5" />
    </svg>
  );
}

/** Trois calques superposés : seule la pagaie bouge. */
function Kayak() {
  const layer = (children: React.ReactNode, className = "") => (
    <div className={`oar ${className}`}><svg viewBox="0 0 220 110" fill="none" strokeLinecap="round" strokeLinejoin="round" overflow="visible" aria-hidden="true">{children}</svg></div>
  );
  return (
    <div className="kayak">
      {layer(<>
        <path d="M100 74 L104 46" stroke={NAVY} strokeWidth="20" />
        <circle cx="108" cy="26" r="10" fill="#A9693C" />
        <path d="M97 22 L99 7 Q108 3 116 7 L119 21 Z" fill="#C8102E" /><path d="M108 5 Q96 5 95 15" stroke={NAVY} strokeWidth="2.5" />
      </>)}
      {layer(<>
        <path d="M62 82 L158 30" stroke={NAVY} strokeWidth="4" />
        <path d="M44 92 L62 82 M158 30 L176 20" stroke={AMBER} strokeWidth="11" />
      </>, "paddle")}
      {layer(<>
        <path d="M103 46 L122 52 M100 50 L92 66" stroke={NAVY} strokeWidth="8" />
        <path d="M4 66 Q58 72 110 72 Q164 72 216 60 Q190 94 110 94 Q36 94 4 66 Z" fill={AMBER} />
        <path d="M24 79 Q110 88 196 76" stroke={NAVY} strokeWidth="3" />
      </>)}
    </div>
  );
}

export function HeroScene() {
  return (
    <div className="hero-scene" aria-hidden="true">
      <Move className="layer" y={[0, -90]}><div className="layer sunrise"><Svg h={520}><circle cx="1010" cy="170" r="150" fill={CREAM} /></Svg></div></Move>
      <Move className="layer" y={[0, 70]}><Svg h={520}><path d={HERO.far} fill={FAR} /></Svg></Move>
      <Move className="layer" y={[0, 20]}>
        <Stage h={520}><Actor parts x={SUMMIT[0]} y={SUMMIT[1] + 6}><FlagParts height={70} scale={0.56} /></Actor></Stage>
        <Svg h={520}><path d={HERO.mid} fill={MID} /></Svg>
      </Move>
      <Move className="layer near" y={[0, -40]}>
        <Svg h={520}><path d={HERO.hill} fill="#28395F" /><path d={HERO.trees} fill={NAVY} /><rect x="-40" y="500" width="1560" height="120" fill={NAVY} /></Svg>
      </Move>
      <svg className="cable" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0 L100 100" vectorEffect="non-scaling-stroke" /></svg>
      <Move className="ride" x={["0%", "75%"]} y={["0%", "75%"]} at={[0, 0.9]}><div className="ride-in"><div className="ride-man"><Rider legs={CREAM} /></div></div></Move>
    </div>
  );
}

/** Rivière : le kayak traverse l'écran au rythme du défilement. */
export function River({ from, to }: { from: string; to: string }) {
  const sea = (y: number, amp: number, len: number, fill: string, x: [number, number]) => (
    <Move className="layer" x={x}><Svg h={320} className="wide"><path d={wave(y, amp, len, 320)} fill={fill} /></Svg></Move>
  );
  return (
    <div className="scene river" data-scroll="cover" style={{ background: from }} aria-hidden="true">
      <Move className="layer" y={[20, -40]}><Svg h={320}><circle cx="480" cy="74" r="44" fill={AMBER} /></Svg></Move>
      <div className="layer"><Svg h={320}><SidiBouSaid /></Svg></div>
      {sea(172, 26, 240, FAR, [-60, 60])}
      <Move className="boat-track" x={["-15%", "88%"]} at={[0.1, 0.95]} rest="translateX(35%)"><div className="boat"><div className="bob"><Kayak /></div></div></Move>
      {sea(210, 24, 200, MID, [70, -70])}
      {sea(250, 22, 280, NAVY, [-60, 60])}
      {sea(296, 16, 340, to, [70, -70])}
    </div>
  );
}

/** La forêt pousse au-dessus de la section suivante. */
export function Forest({ from, dusk }: { from: string; dusk?: boolean }) {
  return (
    <div className={`scene forest ${dusk ? "dusk" : ""}`} data-scroll="cover" style={dusk ? undefined : { background: from }} aria-hidden="true">
      {dusk && <Move className="layer" y={[60, -30]}><Svg h={240}><circle cx="1080" cy="70" r="30" fill="#fff" /></Svg></Move>}
      <Move className="layer" y={[110, 0]} at={[0, 0.7]}><Svg h={240}><path d={FOREST.back} fill={FAR} /></Svg></Move>
      <Move className="layer" y={[170, 0]} at={[0, 0.7]}><Svg h={240}><path d={FOREST.front} fill={NAVY} /></Svg></Move>
      <div className="ground" />
    </div>
  );
}

const CRESTS = [ridge(101, 20, 80, 7, 130), ridge(137, 14, 84, 5, 130), ridge(173, 24, 74, 8, 130)];

/** La section suivante monte en crête par-dessus la précédente. */
export function Crest({ to, back, shape = 0 }: { to: string; back: string; shape?: number }) {
  return (
    <div className="crest" data-scroll="cover" aria-hidden="true">
      <Move className="layer" y={[70, 0]} at={[0, 0.8]}><Svg h={130}><path d={CRESTS[(shape + 1) % 3]} fill={back} transform="translate(0 -14)" /></Svg></Move>
      <div className="layer"><Svg h={130}><path d={CRESTS[shape]} fill={to} /><rect x="-40" y="126" width="1560" height="20" fill={to} /></Svg></div>
    </div>
  );
}

/** Dunes du Sud tunisien. */
export function Dunes({ from }: { from: string }) {
  return (
    <div className="scene dunes" data-scroll="cover" style={{ background: from }} aria-hidden="true">
      <Move className="layer" y={[-50, 60]}><Svg h={240}><circle cx="700" cy="70" r="60" fill={AMBER} /></Svg></Move>
      <Move className="layer" x={[-90, 90]}><Svg h={240} className="wide"><path d="M-200 240 V170 C60 150 230 20 430 34 C560 42 640 150 860 140 C1080 130 1190 60 1330 66 C1480 72 1560 130 1700 130 V240 Z" fill="#FFD588" /><path d="M430 34 C560 42 640 150 860 140 C700 190 480 160 430 34 Z" fill="#F8BE58" /><Ksar /></Svg></Move>
      <Move className="layer" x={[80, -80]}><Stage h={240} className="wide"><Caravan /></Stage><Svg h={240} className="wide"><path d="M-200 270 V120 C-20 90 120 190 380 196 C640 200 820 84 1040 92 C1240 100 1380 200 1700 176 V270 Z" fill={AMBER} /><path d="M1040 92 C1240 100 1380 200 1700 176 C1500 236 1160 232 1040 92 Z" fill="#E5941B" /></Svg></Move>
    </div>
  );
}

/** Fin du voyage : le campement, la nuit. */
export function NightCamp() {
  return (
    <div className="scene night" data-scroll="cover" aria-hidden="true">
      {[0, 1].map((half) => (
        <div key={half} className="layer star" style={{ animationDelay: `${-half * 2}s` }}><Svg h={420}>{STARS.filter((_, i) => i % 2 === half).map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fff" />)}</Svg></div>
      ))}
      <Stage h={420}><Actor x={300} y={40} className="shoot"><path d="M0 0 L120 44" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></Actor></Stage>
      <Move className="layer" y={[110, -30]}><Svg h={420}><circle cx="940" cy="110" r="46" fill={CREAM} /></Svg></Move>
      <Move className="layer" y={[50, -10]}><Svg h={420}><path d={NIGHT.ridge} fill="#2C3D65" /></Svg></Move>
      <Move className="layer" y={[40, 0]} at={[0, 0.8]}><Svg h={420}><path d={NIGHT.back} fill="#1F2F54" /><rect x="-40" y="400" width="1560" height="80" fill="#1F2F54" /></Svg></Move>
      <div className="layer">
        <Svg h={420}><path d={NIGHT.front} fill="#142039" /></Svg>
        <Stage h={420}><Actor x={522} y={242} className="glow">{null}</Actor><Actor parts x={486} y={398}><FlagParts height={150} scale={0.72} pole={CREAM} /></Actor></Stage>
        <Svg h={420}>
          <path d="M520 396 L604 262 L688 396 Z" fill={AMBER} />
          <path d="M604 262 L688 396 L722 384 L618 256 Z" fill="#C97F10" />
          <path d="M604 318 L632 396 L576 396 Z" fill={NAVY} />
          <path d="M604 262 L598 250 M604 262 L612 250" stroke={CREAM} strokeWidth="4" strokeLinecap="round" />
          {[[846, 1], [716, -1], [888, 1]].map(([x, s]) => (
            <g key={x} transform={`translate(${x} 0) scale(${s} 1)`} stroke="#0E1729" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <circle cx="0" cy="334" r="9" fill="#0E1729" stroke="none" />
              <path d="M2 353 L6 384" strokeWidth="17" /><path d="M4 386 L-18 374 L-24 394" strokeWidth="9" /><path d="M0 354 L-14 366" strokeWidth="6" />
              {x === 846 && <path d="M-9 330 L-7 317 Q0 313 7 317 L9 330 Z" fill="#C8102E" stroke="none" />}
            </g>
          ))}
          <rect x="-40" y="394" width="1560" height="60" fill="#142039" />
        </Svg>
        <Stage h={420}><Actor parts x={720} y={300}>
          <Part className="fire" origin={[56, 92]}>
            <path d="M56 92 C32 72 48 52 56 30 C66 46 82 54 78 76 C77 86 68 92 56 92 Z" fill={AMBER} />
            <path d="M58 92 C46 82 54 70 60 58 C66 70 74 76 70 86 C68 90 64 92 58 92 Z" fill={CREAM} />
          </Part>
          {[48, 60, 70, 54, 66].map((x, i) => <Part key={x} className="ember" delay={i * 0.7}><circle cx={x} cy="36" r="2.6" fill={AMBER} /></Part>)}
          <Part><path d="M32 96 L84 88 M32 88 L84 96" stroke="#0E1729" strokeWidth="7" strokeLinecap="round" /></Part>
        </Actor></Stage>
      </div>
    </div>
  );
}

/** Sommet à atteindre, de plus en plus haut selon le pack. */
export function Summit({ level }: { level: number }) {
  const top = [74, 44, 12][Math.min(level, 2)];
  const ref = useRef<SVGSVGElement>(null);
  useScene(ref);
  return (
    <svg ref={ref} className="summit" viewBox="0 0 300 120" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <path d={`M10 120 L88 ${(top + 120) / 2 - 6} L112 ${(top + 120) / 2 + 6} L170 ${top} L214 ${top + (120 - top) * 0.45} L232 ${top + (120 - top) * 0.36} L292 120 Z`} fill="currentColor" />
      <g className="flag"><path d={`M170 ${top} V${top - 30}`} stroke="var(--flag-pole)" strokeWidth="3" /><path className="cloth" d={`M171 ${top - 30} L198 ${top - 22} L171 ${top - 14} Z`} fill="var(--flag)" /></g>
    </svg>
  );
}

/** Le bord de l'en-tête est un câble : on y glisse à mesure qu'on descend la page. */
export function ScrollRider() {
  const on = useMotion();
  const wide = useMedia("(min-width: 1100px)");
  const track = useRef<HTMLDivElement>(null);
  const active = on && wide;
  usePageTrack(track, active);
  // Visible seulement pendant le défilement, pour ne jamais cacher un texte qu'on lit
  useEffect(() => {
    if (!active) return;
    let timer = 0;
    const show = () => {
      track.current?.classList.toggle("on", window.scrollY > window.innerHeight);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => track.current?.classList.remove("on"), 450);
    };
    window.addEventListener("scroll", show, { passive: true });
    return () => { window.clearTimeout(timer); window.removeEventListener("scroll", show); };
  }, [active]);
  if (!active) return null;
  return <div className="head-ride" aria-hidden="true"><div ref={track} className="head-track"><div><Rider halo /></div></div></div>;
}

function useMedia(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query), change = () => setMatch(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, [query]);
  return match;
}

/** Fait entrer un bloc quand il arrive à l'écran. */
export function Reveal({ children, as: Tag = "div", kind = "up", delay = 0, className = "" }: { children: React.ReactNode; as?: "div" | "li" | "article"; kind?: "up" | "cut"; delay?: number; className?: string }) {
  const ref = useRef<any>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); o.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" });
    o.observe(ref.current);
    return () => o.disconnect();
  }, []);
  return <Tag ref={ref} className={`rv rv-${kind} ${seen ? "in" : ""} ${className}`} style={{ "--d": `${delay}ms` } as React.CSSProperties}>{children}</Tag>;
}
