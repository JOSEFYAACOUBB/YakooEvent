import { useContext, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Climber } from "./world";
import { api } from "../../lib/api";
import { published } from "../../lib/snapshot";
import { ContentContext, useLang } from "./shared";

const FAQS = [
  {
    q: "Quelles sont les heures d'ouverture ?",
    a: "Yakoo Events est ouvert du mardi au dimanche de 8h00 à 18h00. Les réservations de groupes peuvent être organisées en dehors de ces horaires sur demande. Nous sommes fermés le lundi pour maintenance.",
  },
  {
    q: "Y a-t-il une buvette à Yakoo Events ?",
    a: "Oui, notre buvette est ouverte tous les jours d'exploitation. Elle propose des boissons fraîches et chaudes, des snacks et des repas légers. Pour les groupes importants, un service traiteur peut être organisé sur réservation.",
  },
  {
    q: "Comment effectuer votre réservation ?",
    a: "Vous pouvez réserver directement via notre formulaire en ligne, par téléphone au +216 56 501 005, ou par email à yakoo.event@gmail.com. Un acompte de 30% est requis pour confirmer la réservation.",
  },
  {
    q: "Que dois-je prévoir comme vêtements ?",
    a: "Nous recommandons des vêtements confortables et adaptés aux activités de plein air : pantalon long, t-shirt à manches longues, et chaussures fermées et robustes. Évitez les sandales et les vêtements trop larges pour les activités en hauteur.",
  },
  {
    q: "À partir de quel âge peut-on participer ?",
    a: "La plupart de nos activités sont accessibles dès 6 ans avec encadrement parental. Certaines activités comme le paintball sont réservées aux 12 ans et plus. Contactez-nous pour adapter le programme à votre groupe.",
  },
  {
    q: "Y a-t-il un parking sur place ?",
    a: "Oui, Yakoo Events dispose d'un grand parking gratuit pouvant accueillir cars et véhicules individuels. Le parc est situé Avenue Jugurtha, Tunis, facilement accessible depuis le centre-ville.",
  },
];

export default function FAQ() {
  const photo = useContext(ContentContext)["faq_contact_img"];
  const { t } = useLang();
  const [faqs, setFaqs] = useState<any[]>(published("faq") ?? []);

  useEffect(() => {
    const fetchFaqs = async () => {
      try {
        const { data, error } = await api.from('faq').select('*').order('display_order', { ascending: true });
        if (!error && data && data.length > 0) {
          setFaqs(data);
        } else {
          setFaqs(FAQS);
        }
      } catch (e) {
        console.error(e);
        setFaqs(FAQS);
      }
    };
    fetchFaqs();
  }, []);

  const displayList = faqs.length > 0 ? faqs : FAQS;

  return (
    <section id="faq" className="sec bg-white">
      <div className="wrap faq">
        <div className="faq-side">
          <h2>{t("Questions fréquentes")}</h2>
          {photo ? <img src={photo} alt="" loading="lazy" /> : <Climber />}
        </div>
        <div>
          {displayList.map((f, i) => (
            <details key={i} open={i === 0}>
              <summary>{t(f.question || f.q)}<Plus size={24} /></summary>
              <p>{t(f.answer || f.a)}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
