import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useContent } from "./shared";

/** Survol de la forêt : la photo glisse plus lentement que la page. */
export default function TransitionNatureQuote() {
  const text = useContent();
  const still = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], still ? ["0%", "0%"] : ["-14%", "14%"]);
  return <div className="band" ref={ref}><motion.img src={text("transition_quote_img")} alt="" loading="lazy" style={{ y }} /></div>;
}
