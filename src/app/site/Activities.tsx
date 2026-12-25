import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { supabase } from "../../supabaseClient";
import { Crest, Reveal } from "./scenery";
import { Trail } from "./world";
import { Modal, Pagination, scrollToSection, useLang } from "./shared";

type Activity = {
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

const photo = (a: Activity) => a.img || a.image_url || "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=900&auto=format";
const age = (a: Activity) => a.minAge || a.min_age;
const people = (a: Activity) => a.maxPeople || a.max_people;

function meta(a: Activity, t: (text: string) => string) {
  const from = age(a);
  return [
    a.duration && t(a.duration),
    from && t(/^\d/.test(from) ? `dès ${from}` : from),
    people(a) && t(`jusqu'à ${people(a)} pers.`),
  ].filter(Boolean).join(" · ");
}

export default function Activities() {
  const { t } = useLang();
  const [active, setActive]   = useState("Tous");
  const [selected, setSelected] = useState<Activity | null>(null);
  const [activities, setActivities] = useState<Activity[]>(ACTIVITIES);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const fetchActivities = async () => {
      const { data, error } = await supabase.from('activities').select('*');
      if (!error && data && data.length > 0) {
        setActivities(data);
      }
      setLoading(false);
    };
    fetchActivities();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [active]);

  const filtered = active === "Tous" ? activities : activities.filter((a) => a.category === active);

  const itemsPerPage = 9;
  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginated = filtered.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  const handlePageChange = (pageNum: number) => {
    setPage(pageNum);
    scrollToSection("activites");
  };

  return (
    <>
    <section id="activites" className="sec bg-white">
      <div className="wrap">
        <div className="sec-head">
          <h2>{t("Nos activités")}</h2>
          <p className="lead">{t("Une gamme complète d'expériences conçues pour tous les âges et toutes les envies.")}</p>
        </div>

        <div className="tabs">
          {CATEGORIES.map((c) => (
            <button type="button" key={c} onClick={() => setActive(c)} aria-pressed={active === c}>{t(c)}</button>
          ))}
        </div>

        {loading ? (
          <p>{t("Chargement des activités...")}</p>
        ) : filtered.length === 0 ? (
          <p>{t("Aucune activité dans cette catégorie pour le moment.")}</p>
        ) : (
          <>
            <div className="acts">
              {paginated.map((act, i) => (
                <Reveal key={act.id} kind="cut" delay={(i % 3) * 90} className={i === 0 ? "act-big" : ""}>
                <button type="button" className="act" onClick={() => setSelected(act)}>
                  <div className="act-img"><img src={photo(act)} alt="" loading="lazy" /></div>
                  <h3>{t(act.title)}</h3>
                  <p className="meta">{meta(act, t)}</p>
                  <p className="clip">{t(act.desc || act.description || "")}</p>
                </button>
                </Reveal>
              ))}
            </div>
            <Pagination page={page} total={totalPages} onChange={handlePageChange} />
          </>
        )}
      </div>

      {selected && (
        <Modal wide label={t(selected.title)} onClose={() => setSelected(null)}>
          <img src={photo(selected)} alt="" className="modal-photo" />
          <div className="modal-text">
            <h2>{t(selected.title)}</h2>
            <p className="soft">{t(selected.desc || selected.description || "")}</p>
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
            <button type="button" className="btn btn-amber btn-full" onClick={() => { setSelected(null); scrollToSection("reservation"); }}>
              {t("Réserver cette activité")}
            </button>
          </div>
        </Modal>
      )}
    </section>
    <Crest to="#FFF1D6" back="#F5A623" shape={1} />
    <Trail<Activity> activities={activities} photo={photo} onOpen={setSelected} />
    </>
  );
}
