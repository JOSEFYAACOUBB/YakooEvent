import { useEffect, useRef, useState } from "react";
import { Check, Plus, Search } from "lucide-react";
import { addToDay, bookDay, declare, inDay, toggleDay, useDay } from "../../lib/day";
import { offerTools } from "../../lib/agents";
import { sized } from "../../lib/photo";
import { track } from "../../lib/track";
import { api } from "../../lib/api";
import { published } from "../../lib/snapshot";
import { Crest, Reveal } from "./scenery";
import { ActivityArt } from "./ActivityArt";
import { Trail } from "./world";
import { Modal, calm, useLang } from "./shared";
import { Tale } from "./Tale";
import { Quiz } from "./Quiz";

type Activity = {
  /** Nom exact dans la base, pour les statistiques. */
  raw?: string;
  id: number | string;
  title: string;
  category: string;
  desc?: string;
  description?: string;
  img?: string;
  image_url?: string;
  duration?: string;
  minAge?: string;
  min_age?: string;
  maxPeople?: string | number;
  max_people?: number;
  highlights?: string[];
};

const ACTIVITIES: Activity[] = [
  {
    id: 1, title: "Accrobranche", category: "Aventure",
    desc: "Parcours acrobatiques dans les arbres pour petits et grands. Sensations fortes garanties en pleine forêt tunisienne. Plusieurs niveaux de difficulté adaptés à tous.",
    img: "https://images.unsplash.com/photo-1648853070657-6d58398bee93?w=600&h=400&fit=crop&auto=format",
    duration: "2–3 heures", minAge: "6 ans", maxPeople: "8",
    highlights: ["Équipements fournis", "Encadrement certifié", "Plusieurs niveaux", "Assurance incluse"],
  },
  {
    id: 2, title: "Kayak", category: "Aventure",
    desc: "Descendez les rapides ou explorez des eaux calmes. Une aventure aquatique mémorable en pleine nature. Idéal pour renforcer la cohésion et partager des moments inoubliables.",
    img: "https://images.unsplash.com/photo-1480480565647-1c4385c7c0bf?w=600&h=400&fit=crop&auto=format",
    duration: "1–3 heures", minAge: "8 ans", maxPeople: "6",
    highlights: ["Kayaks fournis", "Gilets de sauvetage", "Guide accompagnateur", "Photos souvenir"],
  },
  {
    id: 3, title: "Paintball", category: "Aventure",
    desc: "Affrontez vos amis ou collègues dans une partie de paintball épique au cœur du parc. Stratégie, adrénaline et bonne humeur au rendez-vous.",
    img: "https://images.unsplash.com/photo-1774599661355-327e322f53c2?w=600&h=400&fit=crop&auto=format",
    duration: "1–2 heures", minAge: "12 ans", maxPeople: "10",
    highlights: ["Masques protecteurs", "Combinaisons fournies", "Munitions incluses", "Arbitrage professionnel"],
  },
  {
    id: 4, title: "Tyrolienne", category: "Aventure",
    desc: "Glissez à toute vitesse suspendu entre les arbres et découvrez le parc depuis les hauteurs. La tyrolienne offre une vue imprenable et des sensations uniques.",
    img: "https://images.unsplash.com/photo-1637511077877-3c6a00eb32ba?w=600&h=400&fit=crop&auto=format",
    duration: "1 heure", minAge: "6 ans", maxPeople: "1",
    highlights: ["Harnais certifié", "Contrôle sécurité", "Briefing obligatoire", "Photos en vol"],
  },
  {
    id: 5, title: "Mur d'escalade", category: "Aventure",
    desc: "Dépassez vos limites sur notre mur d'escalade intérieur et extérieur. Activité ouverte à tous les niveaux avec un encadrement expert et bienveillant.",
    img: "https://images.unsplash.com/photo-1624410722888-eeb4f0c99905?w=600&h=400&fit=crop&auto=format",
    duration: "1–2 heures", minAge: "5 ans", maxPeople: "4",
    highlights: ["Chaussons fournis", "Baudrier inclus", "Initiation disponible", "Moniteur certifié"],
  },
  {
    id: 6, title: "Tir à l'arc", category: "Aventure",
    desc: "Précision et concentration au programme. Le tir à l'arc est idéal pour tous les âges. Initiation et perfectionnement assurés par nos instructeurs qualifiés.",
    img: "https://images.unsplash.com/photo-1771525552094-ce394cf95343?w=600&h=400&fit=crop&auto=format",
    duration: "1 heure", minAge: "6 ans", maxPeople: "8",
    highlights: ["Arcs et flèches fournis", "Cibles homologuées", "Instructeur qualifié", "Zones sécurisées"],
  },
  {
    id: 7, title: "Team Building Jeux", category: "Team Building",
    desc: "Renforcez la cohésion de votre équipe avec nos jeux collectifs conçus par des experts en dynamique de groupe. Engagement garanti pour tous les participants.",
    img: "https://images.unsplash.com/photo-1780733063138-8a847437ab96?w=600&h=400&fit=crop&auto=format",
    duration: "3–4 heures", minAge: "16 ans", maxPeople: "20",
    highlights: ["Animateur dédié", "Jeux personnalisés", "Bilan de cohésion", "Certificat participation"],
  },
  {
    id: 8, title: "Séminaire", category: "Scientifiques",
    desc: "Organisez vos séminaires dans un cadre verdoyant et inspirant loin du stress urbain. Nos espaces sont équipés pour accueillir toutes tailles de groupes.",
    img: "https://images.unsplash.com/photo-1780733066784-64ae88196345?w=600&h=400&fit=crop&auto=format",
    duration: "Journée entière", minAge: "Tout âge", maxPeople: "50",
    highlights: ["Vidéoprojecteur", "Connexion Wi-Fi", "Restauration disponible", "Parking gratuit"],
  },
  {
    id: 9, title: "Dortoire", category: "Hébergement & Camping",
    desc: "Hébergement collectif confortable pour vos groupes. Nuitées en pleine nature avec tout le confort nécessaire pour une retraite professionnelle ou scolaire réussie.",
    img: "https://images.unsplash.com/photo-1758272959533-201492a5d36c?w=600&h=400&fit=crop&auto=format",
    duration: "Nuit", minAge: "Tout âge", maxPeople: "30",
    highlights: ["Lits superposés", "Sanitaires communs", "Draps inclus", "Sécurité 24h/24"],
  },
  {
    id: 10, title: "Tentes", category: "Hébergement & Camping",
    desc: "Camping sous tentes avec équipements fournis. Vivez l'expérience authentique de la nuit en forêt dans un environnement sécurisé et encadré par nos équipes.",
    img: "https://images.unsplash.com/photo-1668784730042-fce64ac09628?w=600&h=400&fit=crop&auto=format",
    duration: "Nuit", minAge: "Tout âge", maxPeople: "20",
    highlights: ["Tentes fournies", "Sacs de couchage", "Éclairage inclus", "Feu de camp"],
  },
  {
    id: 11, title: "Animation et clown", category: "Anniversaires",
    desc: "Animations festives pour anniversaires et événements familiaux. Spectacles personnalisés pour l'occasion avec des artistes professionnels et créatifs.",
    img: "https://images.unsplash.com/photo-1531204709756-1c7a41bf8936?w=600&h=400&fit=crop&auto=format",
    duration: "1–2 heures", minAge: "3 ans", maxPeople: "30",
    highlights: ["Spectacle personnalisé", "Maquillage artistique", "Jeux interactifs", "Photos incluses"],
  },
  {
    id: 12, title: "Conférences & fêtes", category: "Centre de formation",
    desc: "Espaces dédiés aux conférences, formations et célébrations de toute nature. Infrastructure moderne et modulable au cœur de la nature pour des événements mémorables.",
    img: "https://images.unsplash.com/photo-1536639070539-43ec572aca6d?w=600&h=400&fit=crop&auto=format",
    duration: "Sur mesure", minAge: "Tout âge", maxPeople: "100",
    highlights: ["Salle modulable", "Équipement son/lumière", "Service traiteur", "Coordination événement"],
  },
];

const CATEGORIES = ["Tous", "Aventure", "Team Building", "Hébergement & Camping", "Scientifiques", "Centre de formation", "Anniversaires"];

const photo = (a: Activity) => a.img || a.image_url || "";
/** La photo de l'équipe, sinon un dessin choisi d'après le nom. */
const Picture = ({ a, className }: { a: Activity; className?: string }) => photo(a)
  ? <img src={sized(photo(a), className ? 1200 : 700)} alt="" loading="lazy" className={className} />
  : <div className={className}><ActivityArt title={a.title} category={a.category} /></div>;
// L'équipe écrit « 6 » ou « 6 ans »
const age = (a: Activity) => { const v = String(a.minAge || a.min_age || "").trim(); return /^\d+$/.test(v) ? `${v} ans` : v; };
// Texte automatique écrit par l'admin : ce n'est pas une description pour les visiteurs
const about = (a: Activity) => { const d = a.desc || a.description || ""; return d.startsWith("Activité ajoutée depuis") ? "" : d; };
const people = (a: Activity) => a.maxPeople || a.max_people;

function meta(a: Activity, t: (text: string) => string) {
  const from = age(a);
  return [
    a.duration && t(a.duration),
    from && t(/^\d/.test(from) ? `dès ${from}` : from),
    people(a) && t(`jusqu'à ${people(a)} pers.`),
  ].filter(Boolean).join(" · ");
}

function AddButton({ title, on }: { title: string; on: boolean }) {
  const { t } = useLang();
  return (
    <button type="button" className="add" aria-pressed={on} aria-label={`${t("Ajouter à ma journée")} : ${t(title)}`} onClick={() => toggleDay(title)}>
      {on ? <Check size={20} strokeWidth={3} /> : <Plus size={20} strokeWidth={3} />}<span>{t(on ? "Choisie" : "Ajouter")}</span>
    </button>
  );
}

/** Premier nombre écrit par l'équipe (« 6 », « 6 ans », « dès 6 ans »), ou undefined si rien n'est précisé. */
const numberIn = (v?: string | number) => { const n = String(v ?? "").match(/\d+/); return n ? Number(n[0]) : undefined; };
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f\u064b-\u0652]/g, "").replace(/’/g, "'").toLowerCase();
const AGES = [4, 6, 8, 10, 12, 16];
const GROUPS = [5, 10, 20, 50];

const score = (a: Activity) => (photo(a) ? 4 : 0) + (about(a) ? 2 : 0) + (age(a) || people(a) ? 1 : 0);
/** Les vraies photos d'abord. Si deux fiches portent le même nom, seule la plus complète est montrée. */
function tidy(list: Activity[]) {
  const best = new Map<string, Activity>();
  for (const a of [...list].sort((x, y) => score(y) - score(x))) {
    const key = plain(a.title).replace(/\s+/g, " ").trim();
    if (!best.has(key)) best.set(key, { ...a, raw: a.title, title: calm(a.title) });
  }
  return [...best.values()];
}

const FIRST = 6, MORE = 9;

export default function Activities() {
  const { t } = useLang();
  const day = useDay();
  const [query, setQuery] = useState("");
  const [minAge, setMinAge] = useState(0);
  const [group, setGroup] = useState(0);
  const [active, setActive]   = useState("Tous");
  const [selected, setSelected] = useState<Activity | null>(null);
  const open = (a: Activity) => { track("activity", a.raw ?? a.title); setSelected(a); };
  const [activities, setActivities] = useState<Activity[]>(() => (published("activities")?.length ? tidy(published("activities")!) : ACTIVITIES));
  const [loading, setLoading] = useState(!published("activities"));
  const [limit, setLimit] = useState(FIRST);

  useEffect(() => {
    const fetchActivities = async () => {
      const { data, error } = await api.from('activities').select('*');
      if (!error && data && data.length > 0) {
        setActivities(tidy(data));
        declare("activities", data.map((a: Activity) => a.title));
      }
      setLoading(false);
    };
    fetchActivities();
  }, []);

  // Assistants IA : la liste toujours à jour, sans réinscrire les outils
  const latest = useRef(activities);
  latest.current = activities;
  useEffect(() => offerTools(() => latest.current.map((a) => ({ nom: a.title, categorie: a.category, details: [meta(a, (x) => x), about(a)].filter(Boolean).join(". ") }))), []);

  useEffect(() => {
    setLimit(FIRST);
  }, [active, query, minAge, group]);

  const used = new Set(activities.map((a) => a.category).filter(Boolean));
  const categories = ["Tous", ...CATEGORIES.filter((c) => used.has(c)), ...[...used].filter((c) => !CATEGORIES.includes(c))];
  // Un filtre n'a de sens que si l'équipe a rempli l'information
  const ages = activities.filter((a) => numberIn(age(a))).length;
  const sizes = activities.filter((a) => numberIn(people(a))).length;
  const words = plain(query).split(/\s+/).filter(Boolean);
  const matches = activities.filter((a) => {
    const text = plain([a.title, t(a.title), a.category, t(a.category || ""), about(a), t(about(a))].join(" "));
    return words.every((w) => text.includes(w));
  }).filter((a) => active === "Tous" || a.category === active)
    // Sans précision, l'activité reste visible : on ne la cache pas à tort
    .filter((a) => !minAge || (numberIn(age(a)) ?? 0) <= minAge)
    .filter((a) => !group || (numberIn(people(a)) ?? Infinity) >= group);
  // Avec un âge choisi, celles dont l'âge est précisé passent devant
  const filtered = minAge ? [...matches].sort((a, b) => Number(!numberIn(age(a))) - Number(!numberIn(age(b)))) : matches;
  const filtering = !!(words.length || minAge || group);
  const clear = () => { setQuery(""); setMinAge(0); setGroup(0); setActive("Tous"); };

  const shown = filtered.slice(0, limit);

  // Sur téléphone, les boutons flottants s'effacent pour ne pas couvrir les « + »
  const list = useRef<HTMLDivElement>(null);
  const hasList = !loading && shown.length > 0;
  useEffect(() => {
    if (!list.current) return;
    const html = document.documentElement;
    const watch = new IntersectionObserver(([e]) => html.classList.toggle("at-list", e.isIntersecting), { rootMargin: "-30% 0px 0px 0px" });
    watch.observe(list.current);
    return () => { watch.disconnect(); html.classList.remove("at-list"); };
  }, [hasList]);

  return (
    <>
    <section id="activites" className="sec bg-white">
      <div className="wrap">
        <div className="sec-head">
          <Tale hour={0.2}>Le matin est à vous. Par quoi on commence ?</Tale>
          <h2>{t("Nos activités")}</h2>
        </div>

        {!loading && activities.length > 3 && (
          <Quiz list={activities.map((a) => ({ ...a, from: numberIn(age(a)), photo: !!photo(a) }))} card={(a) => (
            <>
              <div className="act-img"><Picture a={a} /></div>
              <div><h3>{t(a.title)}</h3>{meta(a, t) && <p className="meta">{meta(a, t)}</p>}</div>
              <AddButton title={a.title} on={inDay(day, a.title)} />
            </>
          )} />
        )}

        <div className="find" >
          <label className="find-q">
            <Search size={20} aria-hidden="true" />
            <input className="inp" type="search" enterKeyHint="search" maxLength={60} placeholder={t("Chercher une activité")} aria-label={t("Chercher une activité")} value={query}
              onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
          </label>
          {ages >= 3 && (
            <select className="inp" aria-label={t("Âge du plus jeune")} value={minAge} onChange={(e) => setMinAge(Number(e.target.value))}>
              <option value={0}>{t("Âge du plus jeune")}</option>
              {AGES.map((n) => <option key={n} value={n}>{t(`${n} ans`)}</option>)}
            </select>
          )}
          {sizes > activities.length / 2 && (
            <select className="inp" aria-label={t("Taille du groupe")} value={group} onChange={(e) => setGroup(Number(e.target.value))}>
              <option value={0}>{t("Taille du groupe")}</option>
              {GROUPS.map((n) => <option key={n} value={n}>{t(`${n} pers.`)}</option>)}
            </select>
          )}
        </div>
        <div className="tabs">
          {categories.map((c) => (
            <button type="button" key={c} onClick={() => setActive(c)} aria-pressed={active === c}>{t(c)}</button>
          ))}
        </div>

        {loading ? (
          <p>{t("Chargement des activités...")}</p>
        ) : filtered.length === 0 ? (
          <div className="find-none" role="status">
            <p>{t("Aucune activité ne correspond à votre recherche.")}</p>
            <button type="button" className="btn btn-line" onClick={clear}>{t("Voir toutes les activités")}</button>
          </div>
        ) : (
          <>
            {filtering && (
              <p className="found" role="status">
                {t(filtered.length === 1 ? "1 activité trouvée" : `${filtered.length} activités trouvées`)}
                {minAge > 0 && filtered.some((a) => !numberIn(age(a))) && <span>{t("Si l'âge n'est pas indiqué, nous le vérifions avec vous.")}</span>}
              </p>
            )}
            <div className="acts" ref={list}>
              {shown.map((act, i) => (
                <Reveal key={act.id} kind="cut" delay={(i % 3) * 90} className={i === 0 ? "act-big" : ""}>
                <div className="act-wrap">
                <button type="button" className="act" onClick={() => open(act)}>
                  <div className="act-img"><Picture a={act} /></div>
                  <h3>{t(act.title)}</h3>
                  {meta(act, t) && <p className="meta">{meta(act, t)}</p>}
                  {about(act) && <p className="clip">{t(about(act))}</p>}
                </button>
                <AddButton title={act.title} on={inDay(day, act.title)} />
                </div>
                </Reveal>
              ))}
            </div>
            {filtered.length > limit && (
              <div className="more">
                <button type="button" className="btn btn-line" onClick={() => setLimit(limit + MORE)}>{t("Voir plus d'activités")}</button>
              </div>
            )}
          </>
        )}
      </div>

      {selected && (
        <Modal wide label={t(selected.title)} onClose={() => setSelected(null)}>
          <Picture a={selected} className="modal-photo" />
          <div className="modal-text">
            <h2>{t(selected.title)}</h2>
            {about(selected) && <p className="soft">{t(about(selected))}</p>}
            {selected.highlights && selected.highlights.length > 0 && (
              <ul className="checks">
                {selected.highlights.map((h) => <li key={h}><Check size={20} strokeWidth={3} />{t(h)}</li>)}
              </ul>
            )}
            <dl className="specs">
              <div><dt>{t("Durée")}</dt><dd>{t(selected.duration || "Sur demande")}</dd></div>
              <div><dt>{t("Capacité")}</dt><dd>{t(people(selected) ? `${people(selected)} pers.` : "Sur demande")}</dd></div>
              <div><dt>{t("Âge minimum")}</dt><dd>{t(age(selected) || "Tout âge")}</dd></div>
            </dl>
            <div className="modal-go">
              <button type="button" className="btn btn-amber" onClick={() => { addToDay(selected.title); setSelected(null); bookDay(); }}>{t("Réserver cette activité")}</button>
              <button type="button" className="btn btn-line" onClick={() => { toggleDay(selected.title); setSelected(null); }}>
                {t(inDay(day, selected.title) ? "Retirer de ma journée" : "Ajouter à ma journée")}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </section>
    <Crest to="#FFF1D6" back="#F5A623" shape={1} />
    <Trail<Activity> activities={activities} picture={(a) => <Picture a={a} />} onOpen={open} />
    </>
  );
}
