import { useEffect, useRef, useState } from "react";
import { addToDay, bookDay } from "../../lib/day";
import { Modal, useLang } from "./shared";

type Pick = { id: string | number; title: string; category: string; from?: number; photo: boolean };

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
/** Mots des noms et catégories qui répondent à chaque envie. */
const MOODS: Record<string, RegExp> = {
  calme: /domino|dama|dame|jenga|pech|echec|labyrinthe|x ?o\b|puzzle|billard/,
  defi: /dart|flech|\barc\b|fantou|quilibre|twister|ecrou|entonnoir|cible|geant|challenge/,
  frisson: /tyrol|accro|kayak|paint|escalad|aventure|geo/,
  nuit: /tente|camp|heberg|dorto|bivouac|nuit/,
};
const COMPANY: Record<string, RegExp> = {
  amis: /paint|jenga|twister|aventure/,
  famille: /domino|dama|ballon|pech|anim|clown|anniv/,
  collegues: /team|equipe|challenge|seminaire/,
  ecole: /scien|atelier|robot|ecrou|ballon|labyrinthe|team/,
};

const STEPS = [
  { q: "Avec qui venez-vous ?", options: [["amis", "Entre amis"], ["famille", "En famille"], ["collegues", "Entre collègues"], ["ecole", "Avec une école ou un club"]] },
  { q: "Quel âge a le plus jeune ?", options: [["5", "Moins de 6 ans"], ["6", "6 à 9 ans"], ["10", "10 à 13 ans"], ["14", "14 ans et plus"]] },
  { q: "De quoi avez-vous envie ?", options: [["calme", "Jouer tranquillement"], ["defi", "Relever des défis"], ["frisson", "Avoir des frissons"], ["nuit", "Dormir dans la nature"]] },
];

/** Trois idées parmi les vraies activités, jamais au-dessus de l'âge indiqué. */
export function suggest(list: Pick[], [who, age, mood]: string[]) {
  const score = (a: Pick) => {
    const name = plain(a.title), all = `${name} ${plain(a.category)}`;
    return (MOODS[mood].test(name) ? 6 : MOODS[mood].test(all) ? 4 : 0) + (COMPANY[who].test(all) ? 2 : 0) + (a.photo ? 1 : 0) + (a.from ? 0.5 : 0);
  };
  // Deux fiches presque identiques (« Domino géant », « Dominou geant ») comptent pour une seule idée
  const seen = new Set<string>();
  return list.filter((a) => !a.from || a.from <= Number(age)).sort((a, b) => score(b) - score(a)).filter((a) => {
    const root = plain(a.title).replace(/^(jeux?|le|la|les)\b[ ']*(de |des |du |d')?/, "").slice(0, 5);
    return !seen.has(root) && seen.add(root);
  }).slice(0, 3);
}

/** Boussole : l'aiguille tourne à chaque réponse et finit plein nord. */
export const Compass = ({ step = 0 }: { step?: number }) => (
  <svg className="compass" viewBox="-60 -60 120 120" aria-hidden="true">
    <circle r="54" fill="#fff" stroke="#1B2A4A" strokeWidth="8" />
    {[0, 90, 180, 270].map((a) => <path key={a} d="M0 -45 V-37" transform={`rotate(${a})`} stroke="#1B2A4A" strokeWidth="5" strokeLinecap="round" />)}
    <g className="needle" style={{ transform: `rotate(${[-125, 70, -40, 0][step]}deg)` }}>
      <path d="M0 -36 L11 0 H-11 Z" fill="#F5A623" /><path d="M0 36 L11 0 H-11 Z" fill="#1B2A4A" /><circle r="4.5" fill="#fff" />
    </g>
  </svg>
);

export function Quiz<T extends Pick>({ list, card }: { list: T[]; card: (a: T) => React.ReactNode }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState<string[]>([]);
  const title = useRef<HTMLHeadingElement>(null);
  const step = answers.length, done = step === STEPS.length;
  useEffect(() => { if (open && step) title.current?.focus(); }, [step, open]);
  const ideas = done ? (suggest(list, answers) as T[]) : [];

  return (
    <>
      <div className="quiz-card">
        <Compass />
        <p><strong>{t("Vous hésitez ?")}</strong> {t("Trois questions, trois idées pour votre groupe.")}</p>
        <button type="button" className="btn btn-navy" onClick={() => { setAnswers([]); setOpen(true); }}>{t("Trouver mon aventure")}</button>
      </div>
      {open && (
        <Modal label={t("Trouver mon aventure")} onClose={() => setOpen(false)}>
          <div className="quiz">
            <div className="quiz-top"><Compass step={step} />{!done && <p className="meta"><bdi>{step + 1} / {STEPS.length}</bdi></p>}</div>
            <h2 key={`titre-${step}`} ref={title} tabIndex={-1}>{t(done ? "Votre cap est trouvé !" : STEPS[step].q)}</h2>
            {done ? (
              <>
                <div className="quiz-ideas">{ideas.map((a) => <div key={a.id}>{card(a)}</div>)}</div>
                {ideas.some((a) => !a.from) && <p className="soft">{t("Si l'âge n'est pas indiqué, nous le vérifions avec vous.")}</p>}
                <button type="button" className="btn btn-amber" onClick={() => { ideas.forEach((a) => addToDay(a.title)); setOpen(false); bookDay(); }}>{t("Tout choisir et réserver")}</button>
              </>
            ) : (
              <div className="quiz-options" key={step}>
                {STEPS[step].options.map(([key, label]) => <button key={key} type="button" className="opt" onClick={() => setAnswers([...answers, key])}>{t(label)}</button>)}
              </div>
            )}
            {step > 0 && <button type="button" className="quiz-back" onClick={() => setAnswers(done ? [] : answers.slice(0, -1))}>{t(done ? "Recommencer" : "Retour")}</button>}
          </div>
        </Modal>
      )}
    </>
  );
}
