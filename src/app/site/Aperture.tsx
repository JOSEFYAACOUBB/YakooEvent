import { sized, wide } from "../../lib/photo";
import { Move, useMotion } from "../../lib/scroll";
import { usePastPhotos } from "./Gallery";
import { useContent, useLang } from "./shared";

const SPARE = [
  "https://images.unsplash.com/photo-1480480565647-1c4385c7c0bf?w=900&h=1200&fit=crop&auto=format",
  "https://images.unsplash.com/photo-1637511077877-3c6a00eb32ba?w=900&h=1200&fit=crop&auto=format",
];

/** Trois photos taillées en biais comme le logo : elles glissent en place pendant qu'on défile. */
export default function Aperture() {
  const text = useContent();
  const { t } = useLang();
  const on = useMotion();
  const past = usePastPhotos();
  const others = [...past.map((p) => sized(p.image, 900)), ...SPARE];
  const strips = [others[0], wide(text("hero_img")), others[1]];
  return (
    <section className={`aperture on-navy ${on ? "" : "is-still"}`} data-scroll="entry-crossing">
      <div className="aperture-text">
        <p>
          <span className="sr-only">{t("Rien ne vous retient")}</span>
          {t("Rien ne vous retient").split(" ").map((w, i) => (
            <span key={i} className="word" aria-hidden="true"><Move y={["115%", "0%"]} at={[0.42 + i * 0.06, 0.56 + i * 0.06]}>{w}</Move></span>
          ))}
        </p>
        {past.length > 0 && <a href="#photos" className="btn btn-amber">{t("Voir nos événements passés")}</a>}
      </div>
      <div className="strips" aria-hidden="true">
        {strips.map((src, i) => (
          <div key={i} className="strip">
            <Move className="strip-in" y={[i % 2 ? "-100%" : "100%", "0%"]} at={[0.12 + i * 0.08, 0.72 + i * 0.08]}><img src={src} alt="" decoding="async" /></Move>
          </div>
        ))}
      </div>
    </section>
  );
}
