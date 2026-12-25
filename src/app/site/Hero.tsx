import { useLayoutEffect, useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { HeroScene } from "./scenery";
import { useContent, useLang } from "./shared";

/** Coupe le titre en `count` lignes, la plus longue étant la plus courte possible. */
function split(words: string[], count: number): string[] {
  if (count <= 1 || words.length <= 1) return [words.join(" ")];
  if (words.length <= count) return words;
  const longest = (lines: string[]) => Math.max(...lines.map((l) => l.length));
  let best: string[] = [];
  for (let i = 1; i <= words.length - count + 1; i++) {
    const lines = [words.slice(0, i).join(" "), ...split(words.slice(i), count - 1)];
    if (!best.length || longest(lines) < longest(best)) best = lines;
  }
  return best;
}

// Largeur estimée d'une ligne, en em, avant la mesure exacte
const guess = (lines: string[]) => Math.max(...lines.map((l) => l.length)) * 0.84;

export default function Hero() {
  const text = useContent();
  const { lang } = useLang();
  const title = text("hero_title").trim();
  const words = title.split(/\s+/);
  const large = split(words, 2);
  const small = split(words, 4);

  // Mesure le texte réel pour que le titre remplisse la largeur sans jamais dépasser
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    let active = true;
    const measure = () => {
      const h1 = heading.current;
      if (!h1 || !active) return;
      const size = parseFloat(getComputedStyle(h1).fontSize);
      for (const kind of ["lg", "sm"]) {
        const widths = [...h1.querySelectorAll(`.${kind}`)].map((line) => {
          const range = document.createRange();
          range.selectNodeContents(line);
          return range.getBoundingClientRect().width;
        });
        h1.style.setProperty(`--fit-${kind}`, String(Math.max(4, (Math.max(...widths) / size) * 1.01)));
      }
    };
    measure();
    document.fonts.ready.then(measure);
    // La police arabe n'arrive qu'au premier passage en arabe
    document.fonts.addEventListener("loadingdone", measure);
    return () => { active = false; document.fonts.removeEventListener("loadingdone", measure); };
  }, [title]);

  const section = useRef<HTMLElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
  const sink = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 320]);

  return (
    <section id="accueil" className="hero" ref={section}>
      <motion.div className="wrap hero-title" style={{ y: sink }}>
        <div className="hero-fit">
          <h1 key={lang} ref={heading} aria-label={title} style={{ "--fit-lg": guess(large), "--fit-sm": guess(small) } as React.CSSProperties}>
            {large.map((l, i) => <span key={l} className="lg" aria-hidden="true" style={{ "--i": i } as React.CSSProperties}>{l}</span>)}
            {small.map((l, i) => <span key={i} className="sm" aria-hidden="true" style={{ "--i": i } as React.CSSProperties}>{l}</span>)}
          </h1>
        </div>
      </motion.div>
      <HeroScene progress={scrollYProgress} />
      <div className="hero-ground on-navy">
        <div className="wrap">
          <p>{text("hero_subtitle")}</p>
          <div className="hero-cta">
            <a href={text("hero_cta1_url")} className="btn btn-amber">{text("hero_cta1_text")}</a>
            <a href={text("hero_cta2_url")} className="btn btn-line">{text("hero_cta2_text")}</a>
          </div>
        </div>
      </div>
    </section>
  );
}
