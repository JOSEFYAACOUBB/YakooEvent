import { isPhone, wide } from "../../lib/photo";
import { Move, useMotion } from "../../lib/scroll";
import { NAVY } from "./scenery";
import { useContent, useLang } from "./shared";

// Triangle du logo : trois volets se touchent en laissant une ouverture, puis s'écartent
const HALF = isPhone ? 40 : 20;
const edge = (y: number) => ((y - 22) * HALF) / 56;
const OPEN: [number, number] = [0.3, 0.85];

const Shutter = ({ points, x, y }: { points: string; x?: [string, string]; y?: [string, string] }) => (
  <Move className="shutter" x={x} y={y} at={OPEN}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" overflow="visible"><polygon points={points} fill={NAVY} /></svg>
  </Move>
);

/** Le triangle du logo s'ouvre comme une tente, jusqu'à ce que la photo remplisse l'écran. */
export default function Aperture() {
  const text = useContent();
  const { t } = useLang();
  const on = useMotion();
  return (
    <div className={`aperture ${on ? "" : "is-still"}`} data-scroll="entry-crossing">
      <div className="aperture-in">
        <div className="aperture-photo">
          <Move scale={[1.25, 1]} at={[0.3, 1]} img={{ src: wide(text("hero_img")), alt: t("Descente en tyrolienne"), decoding: "async" }} />
        </div>
        {on && <div aria-hidden="true">
          <Shutter points={`-2,-2 ${50 - edge(-2)},-2 ${50 - edge(102)},102 -2,102`} x={["0%", "-72%"]} />
          <Shutter points={`102,-2 ${50 + edge(-2)},-2 ${50 + edge(102)},102 102,102`} x={["0%", "72%"]} />
          <Shutter points="-2,78 102,78 102,102 -2,102" y={["0%", "30%"]} />
        </div>}
        <p className="wrap" aria-label={t("Rien ne vous retient")}>
          {t("Rien ne vous retient").split(" ").map((w, i) => (
            <span key={i} className="word" aria-hidden="true"><Move y={["115%", "0%"]} at={[0.72 + i * 0.05, 0.82 + i * 0.05]}>{w}</Move></span>
          ))}
        </p>
      </div>
    </div>
  );
}
