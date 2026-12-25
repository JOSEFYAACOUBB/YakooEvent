import { useRef } from "react";
import { motion, type MotionValue, useReducedMotion, useScroll, useTransform } from "motion/react";
import { Chechia, FlagPole } from "./tunisia";
import { useLang } from "./shared";
import { AMBER, CREAM, FAR, MID, NAVY, Svg, pines, random, ridge, useDrift } from "./scenery";

/** Un pin isolé, posé sur `base`. */
function pine(x: number, base: number, h: number) {
  const side = (d: number) => [1, 2, 3, 4].map((k) => `L${x + d * h * 0.07 * (k + 0.6)} ${base - h * (1 - k * 0.24)} L${x + d * h * 0.035 * (k + 0.4)} ${base - h * (1.02 - k * 0.24)}`);
  const left = side(-1).map((p) => p.split(" L").reverse().map((q) => q.replace(/^L/, "")).map((q) => `L${q}`).join(" ")).reverse();
  return `M${x} ${base - h} ${side(1).join(" ")} L${x + 3} ${base} L${x - 3} ${base} ${left.join(" ")} Z`;
}

const SKIN = "#A9693C";

/** Randonneur, pieds posés à l'origine, environ 80 unités de haut. */
function Hiker({ shirt, legs = NAVY, pack = NAVY, cheer = false, delay = 0, chechia = false, flag = false }: { chechia?: boolean; flag?: boolean; shirt: string; legs?: string; pack?: string; cheer?: boolean; delay?: number }) {
  const step = { animationDelay: `${-delay}s` };
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g className="hop" style={step}>
        <path className="leg leg-b" style={step} d="M0 -34 L0 -2 L6 -2" stroke={legs} strokeWidth="8" opacity=".8" />
        <path className="leg" style={step} d="M0 -34 L0 -2 L6 -2" stroke={legs} strokeWidth="8" />
        <path d="M-11 -56 L-11 -42" stroke={pack} strokeWidth="13" />
        <path d="M1 -56 L0 -36" stroke={shirt} strokeWidth="14" />
        <circle cx="4" cy="-73" r="7.5" fill={SKIN} />
        {chechia ? <Chechia /> : <path d="M-5 -74 A9 9 0 0 1 13 -76 L17 -74 Z" fill={pack === NAVY ? AMBER : NAVY} />}
        {cheer
          ? <path className="wave" d="M3 -57 L14 -70 L18 -86" stroke={shirt} strokeWidth="6" />
          : <>{flag && <g transform="translate(20 -30)"><FlagPole height={92} scale={0.46} /></g>}<path d="M3 -57 L11 -46 L20 -50" stroke={shirt} strokeWidth="6" /></>}
      </g>
    </g>
  );
}

const GORGE = ridge(211, 40, 120, 7, 320);
const deck = (x: number) => 150 + 46 * (1 - ((x - 720) / 330) ** 2);

function Walker({ progress, lag, children }: { progress: MotionValue<number>; lag: number; children: React.ReactNode }) {
  const x = useTransform(progress, [0.05, 0.95], [560 - lag, 1120 - lag]);
  const y = useTransform(x, (v) => (v < 390 || v > 1050 ? 150 : deck(v)));
  return <motion.g style={{ x, y }}>{children}</motion.g>;
}

/** Le groupe traverse un pont suspendu. */
export function RopeBridge() {
  const { ref, progress, k } = useDrift();
  const still = useTransform(progress, () => 0.5);
  const p = k ? progress : still;
  const far = useTransform(progress, [0, 1], [30 * k, -30 * k]);
  const posts = Array.from({ length: 21 }, (_, i) => 390 + i * 33);
  return (
    <div ref={ref} className="scene bridge" aria-hidden="true">
      <motion.div className="layer" style={{ y: far }}><Svg h={320}><path d={GORGE} fill="#DDE2EC" /></Svg></motion.div>
      <div className="layer">
        <Svg h={320}>
          <path d={pines(311, 152, 60, 120, 46, 160)} fill={FAR} clipPath="url(#banks)" />
          <clipPath id="banks"><rect x="-40" y="0" width="390" height="160" /><rect x="1090" y="0" width="400" height="160" /></clipPath>
          <path d="M-40 150 L392 150 L372 196 L388 232 L340 330 L-40 330 Z" fill={NAVY} />
          <path d="M1480 150 L1048 150 L1070 190 L1052 238 L1104 330 L1480 330 Z" fill={NAVY} />
          <path d="M392 150 L372 196 L388 232 L340 330 L300 330 L330 236 L312 200 L330 150 Z" fill={MID} />
          <path d="M1048 150 L1070 190 L1052 238 L1104 330 L1150 330 L1112 240 L1130 196 L1110 150 Z" fill={MID} />
          <path d="M390 150 Q720 242 1050 150" stroke={NAVY} strokeWidth="7" fill="none" />
          <path d="M390 104 Q720 206 1050 104" stroke={AMBER} strokeWidth="3.5" fill="none" />
          {posts.map((x) => <path key={x} d={`M${x} ${deck(x)} V${104 + 51 * (1 - ((x - 720) / 330) ** 2)}`} stroke={AMBER} strokeWidth="2" />)}
          <path d="M390 154 V96 M1050 154 V96" stroke={NAVY} strokeWidth="9" strokeLinecap="round" />
          <Walker progress={p} lag={210}><Hiker shirt={FAR} legs={NAVY} pack={AMBER} delay={0.5} /></Walker>
          <Walker progress={p} lag={140}><Hiker shirt={AMBER} legs={MID} cheer delay={0.2} /></Walker>
          <Walker progress={p} lag={70}><Hiker shirt={NAVY} legs={FAR} pack={AMBER} chechia delay={0.7} /></Walker>
          <Walker progress={p} lag={0}><Hiker shirt={AMBER} legs={NAVY} flag delay={0} /></Walker>
        </Svg>
      </div>
      <div className="layer"><Svg h={320}><path d={ridge(97, 268, 40, 7, 330)} fill="#fff" /></Svg></div>
    </div>
  );
}

function Balloon({ a, b }: { a: string; b: string }) {
  return (
    <g>
      <path d="M0 -150 C52 -150 74 -112 66 -76 C60 -48 34 -28 16 -8 H-16 C-34 -28 -60 -48 -66 -76 C-74 -112 -52 -150 0 -150 Z" fill={a} />
      <path d="M0 -150 C22 -150 32 -112 28 -76 C25 -48 14 -28 7 -8 H-7 C-14 -28 -25 -48 -28 -76 C-32 -112 -22 -150 0 -150 Z" fill={b} />
      <path d="M-14 -8 L-11 14 M14 -8 L11 14" stroke={NAVY} strokeWidth="2.5" />
      <path d="M-14 14 H14 L11 34 H-11 Z" fill={NAVY} />
      <circle cx="-4" cy="8" r="5" fill={SKIN} /><circle cx="6" cy="9" r="4.5" fill={SKIN} />
    </g>
  );
}

const cloud = (seed: number, y: number, r0: number) => {
  const r = random(seed);
  return Array.from({ length: 30 }, (_, i) => [-60 + i * 54 + r() * 20, y + r() * 26, r0 * (0.6 + r() * 0.7)]);
};
const CLOUDS = [cloud(19, 268, 62), cloud(67, 322, 66)];
const Puffs = ({ row, fill }: { row: number[][]; fill: string }) => <>{row.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={fill} />)}</>;

/** Montgolfières au-dessus des nuages : on quitte la réservation par les airs. */
export function Sky() {
  const { ref, progress, k } = useDrift();
  const y1 = useTransform(progress, [0, 1], [130 * k, -70 * k]);
  const y2 = useTransform(progress, [0, 1], [60 * k, -30 * k]);
  const y3 = useTransform(progress, [0, 1], [190 * k, -100 * k]);
  const back = useTransform(progress, [0, 1], [-60 * k, 60 * k]);
  const front = useTransform(progress, [0, 1], [50 * k, -50 * k]);
  const birds = useTransform(progress, [0, 1], [-160 * k, 260 * k]);
  return (
    <div ref={ref} className="scene sky" aria-hidden="true">
      <motion.div className="layer" style={{ x: back }}><Svg h={360} className="wide"><Puffs row={CLOUDS[0]} fill={CREAM} /></Svg></motion.div>
      <div className="layer">
        <Svg h={360}>
          <motion.g style={{ y: y2 }}><g transform="translate(980 200) scale(.62)"><g className="float"><Balloon a="#fff" b={MID} /></g></g></motion.g>
          <motion.g style={{ y: y1 }}><g transform="translate(640 232)"><g className="float" style={{ animationDelay: "-2s" }}><Balloon a={NAVY} b="#fff" /></g></g></motion.g>
          <motion.g style={{ y: y3 }}><g transform="translate(330 210) scale(.44)"><g className="float" style={{ animationDelay: "-1s" }}><Balloon a={CREAM} b={NAVY} /></g></g></motion.g>
          <motion.g style={{ x: birds }} stroke={NAVY} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {[[790, 74], [826, 52], [850, 92], [890, 66]].map(([x, y], i) => <g key={x} transform={`translate(${x} ${y})`}><path className="bird" style={{ animationDelay: `${-i * 0.23}s` }} d="M-13 -5 Q-6 -8 0 0 Q6 -8 13 -5" /></g>)}
          </motion.g>
        </Svg>
      </div>
      <motion.div className="layer" style={{ x: front }}><Svg h={360} className="wide"><Puffs row={CLOUDS[1]} fill="#fff" /><rect x="-200" y="330" width="1840" height="60" fill="#fff" /></Svg></motion.div>
    </div>
  );
}

/** Une grimpeuse monte la paroi à côté des questions. */
export function Climber() {
  const { ref, progress, k } = useDrift();
  const y = useTransform(progress, [0.15, 0.85], k ? [300, 96] : [190, 190]);
  const rope = useTransform(y, (v) => `M212 30 L${190} ${v - 6}`);
  return (
    <div ref={ref} className="climb" aria-hidden="true">
      <svg viewBox="0 -90 400 510">
        <path d={[[262, 58], [296, 84], [334, 66], [372, 90]].map(([x, h]) => pine(x, 4, h)).join(" ")} fill={FAR} />
        <path d="M400 0 L236 0 L214 34 L232 92 L206 150 L226 214 L196 280 L218 340 L186 420 Q300 398 400 340 Z" fill={NAVY} />
        <path d="M400 0 L290 0 L262 74 L300 160 L268 250 L306 330 L296 388 Q350 370 400 340 Z" fill={MID} />
        <path d="M236 0 L214 34 L232 92 L262 74 L290 0 Z M206 150 L226 214 L268 250 L300 160 Z" fill="#28395F" />
        {[[222, 118], [214, 176], [212, 246], [206, 308], [204, 372], [225, 60]].map(([x, h]) => <path key={h} d={`M${x} ${h} l-13 3 l4 9 l12 -1 Z`} fill={AMBER} />)}
        <motion.path d={rope} stroke={AMBER} strokeWidth="3" fill="none" />
        <circle cx="212" cy="30" r="6" fill="#fff" stroke={AMBER} strokeWidth="3" />
        <motion.g style={{ y }} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <g transform="translate(182 0)">
            <path className="limb-a" d="M0 34 L-10 52 L16 66" stroke={FAR} strokeWidth="10" />
            <path className="limb-b" d="M2 34 L24 44 L20 62" stroke={FAR} strokeWidth="10" />
            <path d="M-2 4 L0 32" stroke={AMBER} strokeWidth="16" />
            <path className="limb-b" d="M0 4 L16 -8 L28 -28" stroke={AMBER} strokeWidth="7" />
            <path className="limb-a" d="M-2 6 L18 6 L28 -6" stroke={AMBER} strokeWidth="7" />
            <path d="M-8 30 L8 33" stroke={NAVY} strokeWidth="4" />
            <circle cx="0" cy="-15" r="9" fill={SKIN} />
            <path d="M-11 -16 A11 11 0 0 1 11 -18 Z" fill={NAVY} />
          </g>
        </motion.g>
      </svg>
    </div>
  );
}

const STOPS = [[110, 370], [305, 150], [500, 370], [695, 150], [890, 370], [1085, 150]];
const PATH = "M-20 470 C30 470 50 370 110 370 C205 370 210 150 305 150 C400 150 405 370 500 370 C595 370 600 150 695 150 C790 150 795 370 890 370 C985 370 990 150 1085 150 C1150 150 1170 60 1230 40";
const PREFERRED = ["Tyrolienne", "Kayak", "Mur d'escalade", "Tir à l'arc", "Paintball", "Tentes"];

/** Carte illustrée : un sentier relie six activités, chaque étape ouvre sa fiche. */
export function Trail<T extends { id: string | number; title: string }>({ activities, photo, onOpen }: { activities: T[]; photo: (a: T) => string; onOpen: (a: T) => void }) {
  const { t } = useLang();
  const box = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: box, offset: ["start 85%", "end 45%"] });
  const drawn = useTransform(scrollYProgress, [0, 1], still ? [1, 1] : [0, 1]);
  const at = (v: number) => {
    const el = line.current;
    return el ? el.getPointAtLength(el.getTotalLength() * v) : { x: -20, y: 470 };
  };
  const x = useTransform(drawn, (v) => at(v).x);
  const y = useTransform(drawn, (v) => at(v).y);

  const first = PREFERRED.map((title) => activities.find((a) => a.title === title)).filter(Boolean) as T[];
  const stops = [...first, ...activities.filter((a) => !first.includes(a))].slice(0, 6);
  if (stops.length < 6) return null;

  return (
    <div className="trail">
      <div className="wrap">
        <h2>{t("Imaginez votre journée")}</h2>
        <p>{t("Suivez le sentier et touchez une étape pour la découvrir.")}</p>
      </div>
      <div className="trail-scroll" ref={box} role="group" aria-label={t("Sentier des activités")}>
        <div className="trail-map">
          <svg viewBox="0 0 1200 520" aria-hidden="true">
            <g fill="none" stroke="#F3D79D" strokeWidth="3">
              <ellipse cx="112" cy="250" rx="96" ry="52" /><ellipse cx="112" cy="250" rx="128" ry="78" />
              <ellipse cx="892" cy="256" rx="116" ry="50" /><ellipse cx="892" cy="256" rx="152" ry="78" />
            </g>
            <path d="M20 190 L74 92 L92 118 L122 60 L196 190 Z" fill={FAR} /><path d="M122 60 L140 92 L124 102 L108 88 Z" fill="#fff" />
            <path d="M806 190 L858 104 L880 128 L918 64 L990 190 Z" fill={MID} /><path d="M918 64 L936 96 L918 106 L904 88 Z" fill="#fff" />
            <path d={[[240, 60], [272, 88], [306, 70], [340, 104], [374, 64]].map(([x, h]) => pine(x, 474, h)).join(" ")} fill={NAVY} />
            <g transform="translate(500 190) scale(.8)"><g className="float"><Balloon a={AMBER} b="#fff" /></g></g>
            <ellipse cx="695" cy="430" rx="104" ry="46" fill={FAR} />
            <path d="M632 420 q12 -9 24 0 t24 0 M690 440 q12 -9 24 0 t24 0 M664 456 q10 -7 20 0 t20 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M1010 480 L1066 388 L1122 480 Z" fill={AMBER} /><path d="M1066 388 L1122 480 L1148 470 L1078 384 Z" fill="#C97F10" /><path d="M1066 428 L1086 480 L1046 480 Z" fill={NAVY} />
            <mask id="walked"><motion.path d={PATH} stroke="#fff" strokeWidth="20" fill="none" style={{ pathLength: drawn }} /></mask>
            <path ref={line} d={PATH} stroke="#E3BE74" strokeWidth="5" strokeDasharray="4 16" strokeLinecap="round" fill="none" />
            <path d={PATH} stroke={NAVY} strokeWidth="6" strokeDasharray="16 13" strokeLinecap="round" fill="none" mask="url(#walked)" />
            <motion.g style={{ x, y }}><g transform="scale(.95)"><Hiker shirt={AMBER} cheer /></g></motion.g>
          </svg>
          {stops.map((a, i) => (
            <button type="button" key={a.id} className="stop" onClick={() => onOpen(a)} style={{ insetInlineStart: `${STOPS[i][0] / 12}%`, top: `${STOPS[i][1] / 5.2}%`, "--tilt": `${[-4, 3, -2, 4, -3, 2][i]}deg` } as React.CSSProperties}>
              <span><img src={photo(a)} alt="" loading="lazy" /><b>{t(a.title)}</b></span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
