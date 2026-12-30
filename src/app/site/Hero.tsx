import { useLayoutEffect, useRef } from "react";
import { Move } from "../../lib/scroll";
import { HeroScene } from "./scenery";
import { useContent, useLang } from "./shared";
import { Tale } from "./Tale";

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

// Largeur des lettres de Tanker, en millièmes d'em : le titre a sa bonne taille avant l'arrivée de la police
const WIDTHS: Record<string, number> = { A: 473, B: 500, C: 474, D: 501, E: 424, F: 420, G: 484, H: 518, I: 242, J: 343, K: 507, L: 392, M: 661, N: 534, O: 488, P: 483, Q: 488, R: 500, S: 464, T: 408, U: 499, V: 467, W: 706, X: 480, Y: 456, Z: 401, "1": 308, "7": 420, " ": 178, ".": 203, ",": 215, "!": 253, ":": 203, ";": 215, "'": 195, "’": 215, "-": 312 };
const widthOf = (line: string) => [...line.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")].reduce((sum, c) => sum + (WIDTHS[c] ?? 490), 0) / 1000;
const guess = (lines: string[]) => Math.max(4, Math.max(...lines.map(widthOf)) * 1.01);

export default function Hero() {
  const text = useContent();
  const { lang } = useLang();
  const title = text("hero_title").trim();
  const words = title.split(/\s+/);
  const large = split(words, 2);
  const small = split(words, words.length > 4 ? 3 : 2);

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
        const fit = Math.max(4, (Math.max(...widths) / size) * 1.01);
        const now = parseFloat(h1.style.getPropertyValue(`--fit-${kind}`));
        // Un écart invisible ne vaut pas de redessiner le titre
        if (fit > now * 1.008 || fit < now * 0.98) h1.style.setProperty(`--fit-${kind}`, String(fit));
      }
    };
    // Avant l'arrivée de la police, une mesure serait fausse et ferait sauter le titre
    document.fonts.ready.then(measure);
    // La police arabe n'arrive qu'au premier passage en arabe
    document.fonts.addEventListener("loadingdone", measure);
    return () => { active = false; document.fonts.removeEventListener("loadingdone", measure); };
  }, [title]);

  return (
    <section id="accueil" className="hero" data-scroll="exit-crossing">
      <Move className="wrap hero-title" y={[0, 320]}>
        <div className="hero-fit">
          <h1 key={lang} ref={heading} aria-label={title} style={{ "--fit-lg": guess(large), "--fit-sm": guess(small) } as React.CSSProperties}>
            {large.map((l, i) => <span key={l} className="lg" aria-hidden="true" style={{ "--i": i } as React.CSSProperties}>{l}</span>)}
            {small.map((l, i) => <span key={i} className="sm" aria-hidden="true" style={{ "--i": i } as React.CSSProperties}>{l}</span>)}
          </h1>
        </div>
      </Move>
      <HeroScene />
      <div className="hero-ground on-navy">
        <div className="wrap">
          <div>
            <Tale hour={0}>Le soleil se lève. Aujourd'hui, le téléphone reste dans la poche.</Tale>
            <p>{text("hero_subtitle")}</p>
          </div>
          <div className="hero-cta">
            <a href={text("hero_cta1_url")} className="btn btn-amber">{text("hero_cta1_text")}</a>
            <a href={text("hero_cta2_url")} className="btn btn-line">{text("hero_cta2_text")}</a>
          </div>
        </div>
      </div>
    </section>
  );
}
