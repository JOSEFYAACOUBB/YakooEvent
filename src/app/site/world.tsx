import { useEffect, useRef } from "react";
import { Actor, Move, Part, Stage, along } from "../../lib/scroll";
import { Hiker, SKIN } from "./Hiker";
import { useLang } from "./shared";
import { AMBER, CREAM, FAR, MID, NAVY, Svg, pines, random, ridge } from "./scenery";

/** Un pin isolé, posé sur `base`. */
function pine(x: number, base: number, h: number) {
  const side = (d: number) => [1, 2, 3, 4].map((k) => `L${x + d * h * 0.07 * (k + 0.6)} ${base - h * (1 - k * 0.24)} L${x + d * h * 0.035 * (k + 0.4)} ${base - h * (1.02 - k * 0.24)}`);
  const left = side(-1).map((p) => p.split(" L").reverse().map((q) => q.replace(/^L/, "")).map((q) => `L${q}`).join(" ")).reverse();
  return `M${x} ${base - h} ${side(1).join(" ")} L${x + 3} ${base} L${x - 3} ${base} ${left.join(" ")} Z`;
}

const GORGE = ridge(211, 40, 120, 7, 320);
const deck = (x: number) => 150 + 46 * (1 - ((x - 720) / 330) ** 2);

function Walker({ lag, children }: { lag: number; children: React.ReactNode }) {
  const point = (v: number): [number, number] => { const x = 560 - lag + v * 560; return [x, x < 390 || x > 1050 ? 150 : deck(x)]; };
  const [x, y] = point(0.5);
  return <Actor parts at={[0.05, 0.95]} frames={along(point)} rest={`translate(${x}%, ${y}%)`}>{children}</Actor>;
}

/** Le groupe traverse un pont suspendu. */
export function RopeBridge() {
  const posts = Array.from({ length: 21 }, (_, i) => 390 + i * 33);
  return (
    <div className="scene bridge" data-scroll="cover" aria-hidden="true">
      <Move className="layer" y={[60, -70]}><Svg h={320}><circle cx="300" cy="112" r="62" fill="#FFD588" /></Svg></Move>
      <Move className="layer" y={[30, -30]}><Svg h={320}><path d={GORGE} fill="#DDE2EC" /></Svg></Move>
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
        </Svg>
        <Stage h={320}>
          <Walker lag={210}><Hiker shirt={FAR} legs={NAVY} pack={AMBER} delay={0.5} /></Walker>
          <Walker lag={140}><Hiker shirt={AMBER} legs={MID} cheer delay={0.2} /></Walker>
          <Walker lag={70}><Hiker shirt={NAVY} legs={FAR} pack={AMBER} delay={0.7} /></Walker>
          <Walker lag={0}><Hiker shirt={AMBER} legs={NAVY} chechia flag delay={0} /></Walker>
        </Stage>
      </div>
      <div className="layer"><Svg h={320}><path d={ridge(97, 268, 40, 7, 330)} fill="#fff" /></Svg></div>
    </div>
  );
}

function Balloon({ a, b, guide }: { a: string; b: string; guide?: boolean }) {
  return (
    <g>
      <path d="M0 -150 C52 -150 74 -112 66 -76 C60 -48 34 -28 16 -8 H-16 C-34 -28 -60 -48 -66 -76 C-74 -112 -52 -150 0 -150 Z" fill={a} />
      <path d="M0 -150 C22 -150 32 -112 28 -76 C25 -48 14 -28 7 -8 H-7 C-14 -28 -25 -48 -28 -76 C-32 -112 -22 -150 0 -150 Z" fill={b} />
      <path d="M-14 -8 L-11 14 M14 -8 L11 14" stroke={NAVY} strokeWidth="2.5" />
      <path d="M-14 14 H14 L11 34 H-11 Z" fill={NAVY} />
      <circle cx="-4" cy="8" r="5" fill={SKIN} /><circle cx="6" cy="9" r="4.5" fill={SKIN} />
      {guide && <path d="M-9 7 L-8 -1 Q-4 -3 0 -1 L1 7 Z" fill="#C8102E" />}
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
  return (
    <div className="scene sky" data-scroll="cover" aria-hidden="true">
      {/* Le soleil passe derrière les nuages */}
      <Move className="layer" y={[-90, 110]}><Svg h={360}><circle cx="1130" cy="196" r="82" fill={CREAM} /></Svg></Move>
      <Move className="layer" x={[-60, 60]}><Svg h={360} className="wide"><Puffs row={CLOUDS[0]} fill={CREAM} /></Svg></Move>
      <Stage h={360}>
        <Actor x={980} y={200} dy={["60%", "-30%"]} className="float"><g transform="scale(.62)"><Balloon a="#fff" b={MID} /></g></Actor>
        <Actor x={640} y={232} dy={["130%", "-70%"]} className="float f2"><Balloon a={NAVY} b="#fff" guide /></Actor>
        <Actor x={330} y={210} dy={["190%", "-100%"]} className="float f3"><g transform="scale(.44)"><Balloon a={CREAM} b={NAVY} /></g></Actor>
        <Actor parts dx={["-160%", "260%"]}>
          {[[790, 74], [826, 52], [850, 92], [890, 66]].map(([x, y], i) => (
            <Part key={x} className="bird" origin={[x, y]} delay={i * 0.23}><path d={`M${x - 13} ${y - 5} q7 -3 13 5 q6 -8 13 -5`} stroke={NAVY} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /></Part>
          ))}
        </Actor>
      </Stage>
      <Move className="layer" x={[50, -50]}><Svg h={360} className="wide"><Puffs row={CLOUDS[1]} fill="#fff" /><rect x="-200" y="330" width="1840" height="60" fill="#fff" /></Svg></Move>
    </div>
  );
}

/** Une grimpeuse monte la paroi à côté des questions. */
export function Climber() {
  return (
    <div className="climb" data-scroll="cover" aria-hidden="true" style={{ "--w": 400, "--h": 510 } as React.CSSProperties}>
      <svg viewBox="0 -90 400 510">
        <path d={[[262, 58], [296, 84], [334, 66], [372, 90]].map(([x, h]) => pine(x, 4, h)).join(" ")} fill={FAR} />
        <path d="M400 0 L236 0 L214 34 L232 92 L206 150 L226 214 L196 280 L218 340 L186 420 Q300 398 400 340 Z" fill={NAVY} />
        <path d="M400 0 L290 0 L262 74 L300 160 L268 250 L306 330 L296 388 Q350 370 400 340 Z" fill={MID} />
        <path d="M236 0 L214 34 L232 92 L262 74 L290 0 Z M206 150 L226 214 L268 250 L300 160 Z" fill="#28395F" />
        {[[222, 118], [214, 176], [212, 246], [206, 308], [204, 372], [225, 60]].map(([x, h]) => <path key={h} d={`M${x} ${h} l-13 3 l4 9 l12 -1 Z`} fill={AMBER} />)}
        <circle cx="212" cy="30" r="6" fill="#fff" stroke={AMBER} strokeWidth="3" />
      </svg>
      <div className="rope"><Actor x={210} dy={["242%", "38%"]} at={[0.15, 0.85]} rest="translateY(132%)"><path d="M0 0 V-420" stroke={AMBER} strokeWidth="3" /></Actor></div>
      <Actor x={182} y={90} dy={["300%", "96%"]} at={[0.15, 0.85]} rest="translateY(190%)">
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path className="limb-a" d="M0 34 L-10 52 L16 66" stroke={FAR} strokeWidth="10" />
            <path className="limb-b" d="M2 34 L24 44 L20 62" stroke={FAR} strokeWidth="10" />
            <path d="M-2 4 L0 32" stroke={AMBER} strokeWidth="16" />
            <path className="limb-b" d="M0 4 L16 -8 L28 -28" stroke={AMBER} strokeWidth="7" />
            <path className="limb-a" d="M-2 6 L18 6 L28 -6" stroke={AMBER} strokeWidth="7" />
            <path d="M-8 30 L8 33" stroke={NAVY} strokeWidth="4" />
            <circle cx="0" cy="-15" r="9" fill={SKIN} />
            <path d="M-11 -16 A11 11 0 0 1 11 -18 Z" fill={NAVY} />
        </g>
      </Actor>
    </div>
  );
}

const STOPS = [[110, 370], [305, 150], [500, 370], [695, 150], [890, 370], [1085, 150]];
const PATH = "M-20 470 C30 470 50 370 110 370 C205 370 210 150 305 150 C400 150 405 370 500 370 C595 370 600 150 695 150 C790 150 795 370 890 370 C985 370 990 150 1085 150 C1150 150 1170 60 1230 40";
const PREFERRED = ["Tyrolienne", "Kayak", "Mur d'escalade", "Tir à l'arc", "Paintball", "Tentes"];

/** Position sur le sentier, v allant de 0 à 1. Mesuré une seule fois, en 41 points. */
const SAMPLES = 40;
let points: [number, number][] | undefined;
const onTrail = (v: number): [number, number] => {
  if (!points) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", PATH);
    const length = path.getTotalLength();
    points = Array.from({ length: SAMPLES + 1 }, (_, i) => { const { x, y } = path.getPointAtLength((length * i) / SAMPLES); return [x, y]; });
  }
  return points[Math.round(v * SAMPLES)];
};
// Le sentier va toujours vers la droite : on dévoile la partie parcourue en écartant un cache
const wipe = (sign: 1 | -1) => () => Array.from({ length: SAMPLES + 1 }, (_, i) => ({ transform: `translate3d(${(sign * (100 - onTrail(i / SAMPLES)[0] / 12)).toFixed(2)}%, 0, 0)` }));
const WALK: [number, number] = [0.12, 0.66];

/*
 * Sur téléphone et tablette, le sentier descend, dans le même sens que le doigt.
 * La hauteur du guide suit exactement la page (voir .lane) : il reste donc visible,
 * que l'on arrive par le haut, par le bas ou par un lien.
 */
const DOWN = "M200 -10 C200 30 168 45 168 85 C168 140 232 175 232 230 C232 285 168 320 168 375 C168 430 232 465 232 520 C232 575 168 610 168 665 C168 720 232 755 232 810 C232 850 190 862 166 892";
const DOWN_H = 930, DOWN_STOPS = [85, 230, 375, 520, 665, 810], DOWN_STEPS = 62;
let descent: [number, number][] | undefined;
/** Point du sentier à chaque hauteur, du haut vers le bas. */
const descend = () => {
  if (descent) return descent;
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", DOWN);
  const length = path.getTotalLength();
  let at = 0;
  return (descent = Array.from({ length: DOWN_STEPS + 1 }, (_, i) => {
    const y = Math.max(8, (DOWN_H * i) / DOWN_STEPS);
    while (at < length && path.getPointAtLength(at).y < y) at += 2;
    const p = path.getPointAtLength(Math.min(at, length));
    return [p.x, p.y] as [number, number];
  }));
};
const downFrames = () => descend().map(([x, y]) => ({ transform: `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0)` }));
/** Le guide regarde là où va le sentier. */
const faceFrames = () => descend().map(([x], i, all) => ({ transform: `scaleX(${(all[Math.min(i + 1, all.length - 1)][0] - all[Math.max(i - 1, 0)][0]) < -0.2 ? -1 : 1})` }));

/** Marque le bloc quand on remonte la page : le guide fait demi-tour. */
function useTurnBack() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let last = window.scrollY;
    const turn = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 6) return;
      ref.current?.toggleAttribute("data-back", y < last);
      last = y;
    };
    window.addEventListener("scroll", turn, { passive: true });
    return () => window.removeEventListener("scroll", turn);
  }, []);
  return ref;
}

/** Carte illustrée : un sentier relie six activités, chaque étape ouvre sa fiche. */
export function Trail<T extends { id: string | number; title: string }>({ activities, picture, onOpen }: { activities: T[]; picture: (a: T) => React.ReactNode; onOpen: (a: T) => void }) {
  const { t } = useLang();
  const back = useTurnBack();
  const first = PREFERRED.map((title) => activities.find((a) => a.title === title)).filter(Boolean) as T[];
  const stops = [...first, ...activities.filter((a) => !first.includes(a))].slice(0, 6);
  if (stops.length < 6) return null;

  return (
    <div className="trail" ref={back}>
      <div className="wrap">
        <h2>{t("Imaginez votre journée")}</h2>
        <p>{t("Suivez le sentier et touchez une étape pour la découvrir.")}</p>
      </div>
      <div className="trail-box" data-scroll="cover" role="group" aria-label={t("Sentier des activités")}>
        <div className="trail-map">
          <div className="trail-art across" aria-hidden="true" style={{ "--w": 1200, "--h": 520 } as React.CSSProperties}>
          <svg viewBox="0 0 1200 520">
            <g fill="none" stroke="#F3D79D" strokeWidth="3">
              <ellipse cx="112" cy="250" rx="96" ry="52" /><ellipse cx="112" cy="250" rx="128" ry="78" />
              <ellipse cx="892" cy="256" rx="116" ry="50" /><ellipse cx="892" cy="256" rx="152" ry="78" />
            </g>
            <path d="M20 190 L74 92 L92 118 L122 60 L196 190 Z" fill={FAR} /><path d="M122 60 L140 92 L124 102 L108 88 Z" fill="#fff" />
            <path d="M806 190 L858 104 L880 128 L918 64 L990 190 Z" fill={MID} /><path d="M918 64 L936 96 L918 106 L904 88 Z" fill="#fff" />
            <path d={[[240, 60], [272, 88], [306, 70], [340, 104], [374, 64]].map(([x, h]) => pine(x, 474, h)).join(" ")} fill={NAVY} />
            <ellipse cx="695" cy="430" rx="104" ry="46" fill={FAR} />
            <path d="M632 420 q12 -9 24 0 t24 0 M690 440 q12 -9 24 0 t24 0 M664 456 q10 -7 20 0 t20 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M1010 480 L1066 388 L1122 480 Z" fill={AMBER} /><path d="M1066 388 L1122 480 L1148 470 L1078 384 Z" fill="#C97F10" /><path d="M1066 428 L1086 480 L1046 480 Z" fill={NAVY} />
            <path d={PATH} stroke="#E3BE74" strokeWidth="5" strokeDasharray="4 16" strokeLinecap="round" fill="none" />
          </svg>
          <Actor x={500} y={190} className="float"><g transform="scale(.8)"><Balloon a={AMBER} b="#fff" /></g></Actor>
          <Move className="walked" frames={wipe(-1)} at={WALK}><Move className="walked-in" frames={wipe(1)} at={WALK}>
            <svg viewBox="0 0 1200 520"><path d={PATH} stroke={NAVY} strokeWidth="6" strokeDasharray="16 13" strokeLinecap="round" fill="none" /></svg>
          </Move></Move>
          <Actor parts frames={along(onTrail, SAMPLES)} at={WALK} rest="translate(1085%, 150%)"><div className="turn"><Hiker shirt={AMBER} chechia cheer /></div></Actor>
          </div>
          <div className="trail-art down" aria-hidden="true" style={{ "--w": 400, "--h": DOWN_H } as React.CSSProperties}>
            <svg viewBox={`0 0 400 ${DOWN_H}`}>
              <g fill="none" stroke="#F3D79D" strokeWidth="3">
                <ellipse cx="322" cy="92" rx="54" ry="38" /><ellipse cx="322" cy="92" rx="75" ry="58" />
                <ellipse cx="78" cy="520" rx="54" ry="38" /><ellipse cx="78" cy="520" rx="75" ry="58" />
              </g>
              <path d="M262 118 L304 44 L318 66 L340 26 L388 118 Z" fill={FAR} /><path d="M340 26 L354 52 L341 60 L328 48 Z" fill="#fff" />
              <path d={[[28, 52], [54, 78], [82, 60], [110, 84], [134, 50]].map(([x, h]) => pine(x, 274, h)).join(" ")} fill={NAVY} />
              <path d="M14 562 L58 486 L76 508 L104 462 L146 562 Z" fill={MID} /><path d="M104 462 L118 494 L104 502 L92 482 Z" fill="#fff" />
              <ellipse cx="322" cy="668" rx="66" ry="32" fill={FAR} />
              <path d="M280 660 q10 -8 20 0 t20 0 M322 676 q10 -8 20 0 t20 0" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" />
              <path d="M24 894 L78 806 L132 894 Z" fill={AMBER} /><path d="M78 806 L132 894 L154 885 L90 802 Z" fill="#C97F10" /><path d="M78 846 L97 894 L59 894 Z" fill={NAVY} />
              <path d={DOWN} stroke="#E3BE74" strokeWidth="5" strokeDasharray="4 16" strokeLinecap="round" fill="none" />
            </svg>
            <Actor x={322} y={412} className="float"><g transform="scale(.62)"><Balloon a={AMBER} b="#fff" /></g></Actor>
            <div className="lane" data-scroll="entry-crossing"><div className="lane-in">
              <Move className="walked" y={["-100%", "0%"]}><Move className="walked-in" y={["100%", "0%"]}>
                <svg viewBox={`0 0 400 ${DOWN_H}`}><path d={DOWN} stroke={NAVY} strokeWidth="6" strokeDasharray="16 13" strokeLinecap="round" fill="none" /></svg>
              </Move></Move>
              <Actor parts frames={downFrames} rest="translate(166%, 892%)"><div className="turn"><Move className="face" frames={faceFrames}><Hiker shirt={AMBER} chechia cheer /></Move></div></Actor>
            </div></div>
          </div>
          {stops.map((a, i) => (
            <button type="button" key={a.id} className="stop" onClick={() => onOpen(a)} style={{ "--x": `${STOPS[i][0] / 12}%`, "--y": `${STOPS[i][1] / 5.2}%`, "--dx": i % 2 ? "80.5%" : "19.5%", "--dy": `${(DOWN_STOPS[i] / DOWN_H) * 100}%`, "--tilt": `${[-4, 3, -2, 4, -3, 2][i]}deg` } as React.CSSProperties}>
              <span>{picture(a)}<b>{t(a.title)}</b></span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
