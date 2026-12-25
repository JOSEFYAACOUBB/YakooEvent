import { useEffect, useRef, useState } from "react";
import { Caravan, FlagPole, Ksar, SidiBouSaid } from "./tunisia";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from "motion/react";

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

function Kayak() {
  return (
    <svg viewBox="0 0 220 110" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M100 74 L104 46" stroke={NAVY} strokeWidth="20" />
      <circle cx="108" cy="26" r="10" fill="#A9693C" />
      <path d="M96 24 A12.5 12.5 0 0 1 121 21 L124 24 Z" fill={NAVY} />
      <g className="paddle">
        <path d="M62 82 L158 30" stroke={NAVY} strokeWidth="4" />
        <path d="M44 92 L62 82 M158 30 L176 20" stroke={AMBER} strokeWidth="11" />
      </g>
      <path d="M103 46 L122 52 M100 50 L92 66" stroke={NAVY} strokeWidth="8" />
      <path d="M4 66 Q58 72 110 72 Q164 72 216 60 Q190 94 110 94 Q36 94 4 66 Z" fill={AMBER} />
      <path d="M24 79 Q110 88 196 76" stroke={NAVY} strokeWidth="3" />
    </svg>
  );
}

/** Décale son contenu pendant que la scène traverse l'écran : effet de profondeur. */
export function useDrift() {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  return { ref, progress: scrollYProgress, k: still ? 0 : 1 };
}

export function HeroScene({ progress }: { progress: ReturnType<typeof useScroll>["scrollYProgress"] }) {
  const k = useReducedMotion() ? 0 : 1;
  const sun = useTransform(progress, [0, 1], [0, 160 * k]);
  const far = useTransform(progress, [0, 1], [0, 70 * k]);
  const mid = useTransform(progress, [0, 1], [0, 20 * k]);
  const near = useTransform(progress, [0, 1], [0, -40 * k]);
  const ride = useTransform(progress, [0, 0.9], ["0%", k ? "75%" : "0%"]);
  return (
    <div className="hero-scene" aria-hidden="true">
      <motion.div className="layer" style={{ y: sun }}><Svg h={520}><circle cx="1010" cy="170" r="150" fill={CREAM} /></Svg></motion.div>
      <motion.div className="layer" style={{ y: far }}>
        <Svg h={520}><path d={HERO.far} fill={FAR} /></Svg>
      </motion.div>
      <motion.div className="layer" style={{ y: mid }}>
        <Svg h={520}><g transform={`translate(${SUMMIT[0]} ${SUMMIT[1] + 6})`}><FlagPole height={70} scale={0.56} /></g><path d={HERO.mid} fill={MID} /></Svg>
      </motion.div>
      <motion.div className="layer" style={{ y: near }}>
        <Svg h={520}><path d={HERO.hill} fill="#28395F" /><path d={HERO.trees} fill={NAVY} /><rect x="-40" y="500" width="1560" height="120" fill={NAVY} /></Svg>
      </motion.div>
      <svg className="cable" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0 L100 100" vectorEffect="non-scaling-stroke" /></svg>
      <motion.div className="ride" style={{ x: ride, y: ride }}><div className="ride-in"><div className="ride-man"><Rider legs={CREAM} /></div></div></motion.div>
    </div>
  );
}

/** Rivière : le kayak traverse l'écran au rythme du défilement. */
export function River({ from, to }: { from: string; to: string }) {
  const { ref, progress, k } = useDrift();
  const boat = useTransform(progress, [0.1, 0.95], k ? ["-15%", "88%"] : ["35%", "35%"]);
  const a = useTransform(progress, [0, 1], [-60 * k, 60 * k]);
  const b = useTransform(progress, [0, 1], [70 * k, -70 * k]);
  return (
    <div ref={ref} className="scene river" style={{ background: from }} aria-hidden="true">
      <div className="layer"><Svg h={320}><SidiBouSaid /></Svg></div>
      <motion.div className="layer" style={{ x: a }}><Svg h={320} className="wide"><path d={wave(172, 26, 240, 320)} fill={FAR} /></Svg></motion.div>
      <motion.div className="boat" style={{ left: boat }}><div className="bob"><Kayak /></div></motion.div>
      <motion.div className="layer" style={{ x: b }}><Svg h={320} className="wide"><path d={wave(210, 24, 200, 320)} fill={MID} /></Svg></motion.div>
      <motion.div className="layer" style={{ x: a }}><Svg h={320} className="wide"><path d={wave(250, 22, 280, 320)} fill={NAVY} /></Svg></motion.div>
      <motion.div className="layer" style={{ x: b }}><Svg h={320} className="wide"><path d={wave(296, 16, 340, 320)} fill={to} /></Svg></motion.div>
    </div>
  );
}

/** La forêt pousse au-dessus de la section suivante. */
export function Forest({ from }: { from: string }) {
  const { ref, progress, k } = useDrift();
  const back = useTransform(progress, [0, 0.7], [110 * k, 0]);
  const front = useTransform(progress, [0, 0.7], [170 * k, 0]);
  return (
    <div ref={ref} className="scene forest" style={{ background: from }} aria-hidden="true">
      <motion.div className="layer" style={{ y: back }}><Svg h={240}><path d={FOREST.back} fill={FAR} /></Svg></motion.div>
      <motion.div className="layer" style={{ y: front }}><Svg h={240}><path d={FOREST.front} fill={NAVY} /></Svg></motion.div>
      <div className="ground" />
    </div>
  );
}

const CRESTS = [ridge(101, 20, 80, 7, 130), ridge(137, 14, 84, 5, 130), ridge(173, 24, 74, 8, 130)];

/** La section suivante monte en crête par-dessus la précédente. */
export function Crest({ to, back, shape = 0 }: { to: string; back: string; shape?: number }) {
  const { ref, progress, k } = useDrift();
  const y = useTransform(progress, [0, 0.8], [70 * k, 0]);
  return (
    <div ref={ref} className="crest" aria-hidden="true">
      <motion.div className="layer" style={{ y }}><Svg h={130}><path d={CRESTS[(shape + 1) % 3]} fill={back} transform="translate(0 -14)" /></Svg></motion.div>
      <div className="layer"><Svg h={130}><path d={CRESTS[shape]} fill={to} /><rect x="-40" y="126" width="1560" height="20" fill={to} /></Svg></div>
    </div>
  );
}

/** Dunes du Sud tunisien. */
export function Dunes({ from }: { from: string }) {
  const { ref, progress, k } = useDrift();
  const back = useTransform(progress, [0, 1], [-90 * k, 90 * k]);
  const front = useTransform(progress, [0, 1], [80 * k, -80 * k]);
  return (
    <div ref={ref} className="scene dunes" style={{ background: from }} aria-hidden="true">
      <motion.div className="layer" style={{ x: back }}><Svg h={240} className="wide"><path d="M-200 240 V170 C60 150 230 20 430 34 C560 42 640 150 860 140 C1080 130 1190 60 1330 66 C1480 72 1560 130 1700 130 V240 Z" fill="#FFD588" /><path d="M430 34 C560 42 640 150 860 140 C700 190 480 160 430 34 Z" fill="#F8BE58" /><Ksar /></Svg></motion.div>
      <motion.div className="layer" style={{ x: front }}><Svg h={240} className="wide"><Caravan progress={progress} moving={k === 1} /><path d="M-200 270 V120 C-20 90 120 190 380 196 C640 200 820 84 1040 92 C1240 100 1380 200 1700 176 V270 Z" fill={AMBER} /><path d="M1040 92 C1240 100 1380 200 1700 176 C1500 236 1160 232 1040 92 Z" fill="#E5941B" /></Svg></motion.div>
    </div>
  );
}

/** Fin du voyage : le campement, la nuit. */
export function NightCamp() {
  const { ref, progress, k } = useDrift();
  const moon = useTransform(progress, [0, 1], [110 * k, -30 * k]);
  const far = useTransform(progress, [0, 1], [50 * k, -10 * k]);
  const back = useTransform(progress, [0, 0.8], [40 * k, 0]);
  return (
    <div ref={ref} className="scene night" aria-hidden="true">
      <div className="layer"><Svg h={420}>{STARS.map(([x, y, s, t], i) => <circle key={i} className="star" cx={x} cy={y} r={s} fill="#fff" style={{ animationDelay: `${-t}s` }} />)}</Svg></div>
      <div className="layer"><Svg h={420}><path className="shoot" d="M300 40 L420 84" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></Svg></div>
      <motion.div className="layer" style={{ y: moon }}><Svg h={420}><circle cx="940" cy="110" r="46" fill={CREAM} /></Svg></motion.div>
      <motion.div className="layer" style={{ y: far }}><Svg h={420}><path d={NIGHT.ridge} fill="#2C3D65" /></Svg></motion.div>
      <motion.div className="layer" style={{ y: back }}><Svg h={420}><path d={NIGHT.back} fill="#1F2F54" /><rect x="-40" y="400" width="1560" height="80" fill="#1F2F54" /></Svg></motion.div>
      <div className="layer">
        <Svg h={420}>
          <defs><radialGradient id="glow"><stop offset="0" stopColor={AMBER} stopOpacity=".5" /><stop offset="1" stopColor={AMBER} stopOpacity="0" /></radialGradient></defs>
          <path d={NIGHT.front} fill="#142039" />
          <ellipse className="glow" cx="752" cy="372" rx="230" ry="130" fill="url(#glow)" />
          <g transform="translate(486 398)"><FlagPole height={150} scale={0.72} pole={CREAM} /></g>
          <path d="M520 396 L604 262 L688 396 Z" fill={AMBER} />
          <path d="M604 262 L688 396 L722 384 L618 256 Z" fill="#C97F10" />
          <path d="M604 318 L632 396 L576 396 Z" fill={NAVY} />
          <path d="M604 262 L598 250 M604 262 L612 250" stroke={CREAM} strokeWidth="4" strokeLinecap="round" />
          <g className="fire">
            <path d="M776 392 C752 372 768 352 776 330 C786 346 802 354 798 376 C797 386 788 392 776 392 Z" fill={AMBER} />
            <path d="M778 392 C766 382 774 370 780 358 C786 370 794 376 790 386 C788 390 784 392 778 392 Z" fill={CREAM} />
          </g>
          {[768, 780, 790, 774, 786].map((x, i) => <circle key={x} className="ember" cx={x} cy="336" r="2.6" fill={AMBER} style={{ animationDelay: `${-i * 0.7}s` }} />)}
          <path d="M752 396 L804 388 M752 388 L804 396" stroke="#0E1729" strokeWidth="7" strokeLinecap="round" />
          {[[846, 1], [716, -1], [888, 1]].map(([x, s]) => (
            <g key={x} transform={`translate(${x} 0) scale(${s} 1)`} stroke="#0E1729" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <circle cx="0" cy="334" r="9" fill="#0E1729" stroke="none" />
              <path d="M2 353 L6 384" strokeWidth="17" /><path d="M4 386 L-18 374 L-24 394" strokeWidth="9" /><path d="M0 354 L-14 366" strokeWidth="6" />
            </g>
          ))}
          <rect x="-40" y="394" width="1560" height="60" fill="#142039" />
        </Svg>
      </div>
    </div>
  );
}

/** Sommet à atteindre, de plus en plus haut selon le pack. */
export function Summit({ level }: { level: number }) {
  const top = [74, 44, 12][Math.min(level, 2)];
  return (
    <svg className="summit" viewBox="0 0 300 120" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <path d={`M10 120 L88 ${(top + 120) / 2 - 6} L112 ${(top + 120) / 2 + 6} L170 ${top} L214 ${top + (120 - top) * 0.45} L232 ${top + (120 - top) * 0.36} L292 120 Z`} fill="currentColor" />
      <g className="flag"><path d={`M170 ${top} V${top - 30}`} stroke="var(--flag-pole)" strokeWidth="3" /><path className="cloth" d={`M171 ${top - 30} L198 ${top - 22} L171 ${top - 14} Z`} fill="var(--flag)" /></g>
    </svg>
  );
}

/** Le bord de l'en-tête est un câble : on y glisse à mesure qu'on descend la page. */
export function ScrollRider() {
  const still = useReducedMotion();
  const { scrollYProgress, scrollY } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 26 });
  const left = useTransform(smooth, (v) => `${v * 100}%`);
  const swing = useSpring(useTransform(useVelocity(scrollY), [-2500, 0, 2500], [-28, 0, 28]), { stiffness: 90, damping: 8 });
  // Visible seulement pendant le défilement, pour ne jamais cacher un texte qu'on lit
  const [moving, setMoving] = useState(false);
  const timer = useRef<number>(0);
  useMotionValueEvent(scrollY, "change", (v) => {
    setMoving(v > window.innerHeight);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMoving(false), 450);
  });
  useEffect(() => () => window.clearTimeout(timer.current), []);
  if (still) return null;
  return <div className="head-ride" aria-hidden="true"><motion.div className={moving ? "on" : ""} style={{ left, rotate: swing }}><Rider halo /></motion.div></div>;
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
