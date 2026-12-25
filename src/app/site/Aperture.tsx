import { useRef } from "react";
import { motion, useMotionTemplate, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useContent, useLang } from "./shared";

/** Le triangle du logo s'ouvre comme une tente, jusqu'à ce que la photo remplisse l'écran. */
export default function Aperture() {
  const text = useContent();
  const { t } = useLang();
  const still = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const apex = useTransform(p, [0.3, 0.85], [22, -170]);
  const half = useTransform(p, [0.3, 0.85], [typeof window !== "undefined" && window.innerWidth < 768 ? 40 : 20, 170]);
  const base = useTransform(p, [0.3, 0.85], [78, 112]);
  const l = useTransform(half, (h) => 50 - h), r = useTransform(half, (h) => 50 + h);
  const clipPath = useMotionTemplate`polygon(50% ${apex}%, ${r}% ${base}%, ${l}% ${base}%)`;
  const scale = useTransform(p, [0.3, 1], [1.25, 1]);
  const words = t("Rien ne vous retient").split(" ");
  return (
    <div ref={ref} className={`aperture ${still ? "is-still" : ""}`}>
      <div className="aperture-in">
        <motion.div className="aperture-photo" style={still ? undefined : { clipPath }}>
          <motion.img src={text("hero_img")} alt={t("Descente en tyrolienne")} style={still ? undefined : { scale }} />
        </motion.div>
        <p className="wrap" aria-label={t("Rien ne vous retient")}>
          {words.map((w, i) => <Word key={i} p={p} from={0.72 + i * 0.05} still={!!still}>{w}</Word>)}
        </p>
      </div>
    </div>
  );
}

function Word({ p, from, still, children }: { p: any; from: number; still: boolean; children: string }) {
  const y = useTransform(p, [from, from + 0.1], ["110%", "0%"]);
  return <span className="word" aria-hidden="true"><motion.span style={still ? undefined : { y }}>{children}</motion.span></span>;
}
