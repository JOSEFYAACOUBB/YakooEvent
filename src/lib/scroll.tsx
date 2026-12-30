import { useEffect, useRef, useSyncExternalStore } from "react";

/*
 * Mouvements liés au défilement.
 * Chaque élément reçoit une animation native « transform », reliée à la position de sa
 * scène (attribut data-scroll) : la carte graphique s'en charge, même si la page calcule.
 * Une scène loin de l'écran est mise en pause et ne coûte rien.
 */

// ── Animations activées ou non ───────────────────────────────────────────────
const KEY = "yakoo-motion";
const listeners = new Set<() => void>();
const saved = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let moving = saved ? saved === "on" : !reduced;
/** L'appareil demande moins de mouvement et le visiteur n'a pas encore choisi. */
export const shouldAskMotion = reduced && !saved;
const apply = () => document.documentElement.classList.toggle("anim", moving);
apply();

export function setMotion(on: boolean) {
  moving = on;
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* sans gravité */ }
  apply();
  listeners.forEach((l) => l());
}
export const useMotion = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => moving, () => moving);

// ── Scènes ───────────────────────────────────────────────────────────────────
type Member = { start: () => void; stop: () => void };
type Scene = { near: boolean; members: Set<Member>; timeline?: unknown };
const scenes = new Map<Element, Scene>();
const observer = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const scene = scenes.get(e.target);
    if (!scene || scene.near === e.isIntersecting) continue;
    scene.near = e.isIntersecting;
    e.target.toggleAttribute("data-off", !scene.near);
    scene.members.forEach((m) => (scene.near ? m.start() : m.stop()));
  }
}, { rootMargin: "35% 0px" });

function join(el: Element, member: Member) {
  let scene = scenes.get(el);
  if (!scene) {
    scenes.set(el, (scene = { near: false, members: new Set() }));
    el.setAttribute("data-off", "");
    observer.observe(el);
  }
  scene.members.add(member);
  if (scene.near) member.start();
  return () => {
    member.stop();
    scene.members.delete(member);
    if (!scene.members.size) { observer.unobserve(el); scenes.delete(el); el.removeAttribute("data-off"); }
  };
}

// ── Navigateurs sans ViewTimeline : on suit le défilement, une lecture par image ──
const native = "ViewTimeline" in window && "ScrollTimeline" in window;
type Driven = { animation: Animation; progress: () => number };
const driven = new Set<Driven>();
let frame = 0;
const update = () => {
  frame = 0;
  const values = [...driven].map((d) => d.progress());
  let i = 0;
  driven.forEach((d) => { d.animation.currentTime = Math.min(1, Math.max(0, values[i++])) * 1000; });
};
const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
function drive(d: Driven) {
  if (!driven.size) { window.addEventListener("scroll", schedule, { passive: true }); window.addEventListener("resize", schedule); }
  driven.add(d);
  schedule();
  return () => {
    driven.delete(d);
    if (!driven.size) { window.removeEventListener("scroll", schedule); window.removeEventListener("resize", schedule); }
  };
}

type Edge = "cover" | "exit-crossing" | "entry-crossing";
function progressOf(el: Element, edge: Edge) {
  const { top, height } = el.getBoundingClientRect(), view = window.innerHeight;
  if (edge === "exit-crossing") return -top / height;
  return (view - top) / (edge === "cover" ? view + height : height);
}

function attach(el: Element, scene: Element, frames: Keyframe[], [from, to]: [number, number]) {
  const edge = (scene.getAttribute("data-scroll") || "cover") as Edge;
  if (native) {
    const info = scenes.get(scene)!;
    info.timeline ??= new (window as any).ViewTimeline({ subject: scene, axis: "block" });
    const animation = el.animate(frames, { timeline: info.timeline, rangeStart: `${edge} ${from * 100}%`, rangeEnd: `${edge} ${to * 100}%`, fill: "both" } as any);
    return () => animation.cancel();
  }
  const animation = el.animate(frames, { duration: 1000, fill: "both" });
  animation.pause();
  const release = drive({ animation, progress: () => (progressOf(scene, edge) - from) / (to - from) });
  return () => { release(); animation.cancel(); };
}

type Pair = [string | number, string | number];
const css = (v: string | number) => (typeof v === "number" ? `${v}px` : v);

/**
 * Bloc qui se déplace pendant que sa scène traverse l'écran.
 * `at` : début et fin du mouvement dans la scène, de 0 à 1. `rest` : position sans animation.
 */
export function Move({ x, y, scale, frames, at = [0, 1], rest, className, style, children, img }: {
  x?: Pair; y?: Pair; scale?: [number, number]; frames?: () => Keyframe[]; at?: [number, number]; rest?: string;
  className?: string; style?: React.CSSProperties; children?: React.ReactNode; img?: React.ImgHTMLAttributes<HTMLImageElement>;
}) {
  const ref = useRef<any>(null);
  const on = useMotion();
  const step = (i: 0 | 1) => ({ transform: `translate3d(${css(x?.[i] ?? 0)}, ${css(y?.[i] ?? 0)}, 0)${scale ? ` scale(${scale[i]})` : ""}` });
  const make = frames ?? (() => [step(0), step(1)]);
  const latest = useRef(make);
  latest.current = make;
  const key = JSON.stringify([x, y, scale, at]);
  useEffect(() => {
    const el = ref.current as HTMLElement, scene = el.closest("[data-scroll]");
    if (!on || !scene) return;
    let detach: (() => void) | undefined;
    return join(scene, {
      start: () => { detach ??= attach(el, scene, latest.current(), at); },
      stop: () => { detach?.(); detach = undefined; },
    });
  }, [on, key]);
  const all = { ref, className, style: rest && !on ? { ...style, transform: rest } : style };
  return img ? <img {...img} {...all} /> : <div {...all}>{children}</div>;
}

/** Suit l'avancée dans la page entière. */
export function usePageTrack(ref: React.RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    const frames = [{ transform: "translateX(0)" }, { transform: "translateX(100%)" }];
    if (native) {
      const animation = el.animate(frames, { timeline: new (window as any).ScrollTimeline({ source: document.documentElement }), fill: "both" } as any);
      return () => animation.cancel();
    }
    const animation = el.animate(frames, { duration: 1000, fill: "both" });
    animation.pause();
    const release = drive({ animation, progress: () => window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight) });
    return () => { release(); animation.cancel(); };
  }, [active]);
}

// ── Dessins mobiles : petits calques, au lieu de redessiner tout le décor ─────
/** Plateau calé exactement comme <Svg h>, où l'on pose des <Actor>. */
export const Stage = ({ h, className = "", children }: { h: number; className?: string; children: React.ReactNode }) => (
  <div className={`stage-box ${className}`}><div className="stage" style={{ "--w": 1440, "--h": h } as React.CSSProperties}>{children}</div></div>
);

/** Pièce mobile d'un personnage : `origin` est son articulation, en unités du dessin. */
export const Part = ({ className = "", origin, delay, children }: { className?: string; origin?: [number, number]; delay?: number; children: React.ReactNode }) => (
  <div className={`part ${className}`} style={{ transformOrigin: origin && `${origin[0]}% ${origin[1]}%`, animationDelay: delay === undefined ? undefined : `${-delay}s` }}>
    <svg viewBox="0 0 100 100" overflow="visible" aria-hidden="true">{children}</svg>
  </div>
);

/** Met en pause les animations d'un bloc quand il est loin de l'écran. */
export function useScene(ref: React.RefObject<Element | null>) {
  useEffect(() => (ref.current ? join(ref.current, { start() {}, stop() {} }) : undefined), []);
}

/** Dessin dont l'origine est en (x, y) du plateau. 1 % de déplacement = 1 unité du dessin. `parts` : fait de <Part>. */
export function Actor({ x = 0, y = 0, children, parts, className, ...move }: { x?: number; y?: number; parts?: boolean; children: React.ReactNode; className?: string } & Pick<React.ComponentProps<typeof Move>, "frames" | "at" | "rest"> & { dx?: Pair; dy?: Pair }) {
  const { dx, dy, ...rest } = move;
  const art = parts ? children : <svg viewBox="0 0 100 100" overflow="visible" aria-hidden="true">{children}</svg>;
  const style = { left: `calc(100% * ${x} / var(--w))`, top: `calc(100% * ${y} / var(--h))` };
  const inner = className ? <div className={className}>{art}</div> : art;
  if (!dx && !dy && !rest.frames) return <div className="actor" style={style}>{inner}</div>;
  return <Move className="actor" style={style} x={dx} y={dy} {...rest}>{inner}</Move>;
}

/** Trajet courbe : `point(v)` donne la position en unités du dessin, v allant de 0 à 1. */
export const along = (point: (v: number) => [number, number], steps = 18) => () =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const [x, y] = point(i / steps);
    return { transform: `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0)` };
  });
