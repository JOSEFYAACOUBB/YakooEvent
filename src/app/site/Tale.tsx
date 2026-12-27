import { useLang } from "./shared";

/**
 * Fil de l'histoire « Une journée chez Yakoo » : une phrase relie chaque section à la suivante.
 * `hour` va de 0 (lever du soleil) à 1 (coucher) ; "nuit" montre la lune.
 */
export function Tale({ hour, children }: { hour: number | "nuit"; children: string }) {
  const { t } = useLang();
  const a = Math.PI * (1 - (hour === "nuit" ? 0.5 : hour));
  return (
    <p className="tale">
      <svg viewBox="-30 -30 60 38" aria-hidden="true">
        <path d="M-22 0 A22 22 0 0 1 22 0" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="1 5" strokeLinecap="round" />
        <path d="M-29 2 H29" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        {hour === "nuit"
          ? <path d="M4 -29 A9 9 0 1 0 8 -15 A8 8 0 0 1 4 -29 Z" className="tale-sun" />
          : <circle cx={22 * Math.cos(a)} cy={-22 * Math.sin(a)} r="7.5" className="tale-sun" />}
      </svg>
      <span>{t(children).replace(/ ([:;!?])/g, "\u00a0$1")}</span>
    </p>
  );
}
