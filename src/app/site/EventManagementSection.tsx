import { Reveal } from "./scenery";
import { useLang } from "./shared";

const SERVICES = [
  { title: "Team Building & Corporate", desc: "Renforcez la cohésion de vos équipes avec des challenges sur mesure, des chasses au trésor et des parcours d'aventure en pleine nature." },
  { title: "Anniversaires & Fêtes", desc: "Des formules complètes pour petits et grands : gâteau, animateurs dédiés, activités encadrées et moments inoubliables assurés." },
  { title: "Sorties Scolaires & Clubs", desc: "Sensibilisation à l'environnement et dépassement de soi à travers des ateliers scientifiques et des parcours sportifs adaptés à tous les âges." },
  { title: "Événements sur Mesure", desc: "Que ce soit pour une fête de famille, un enterrement de vie de célibataire ou un événement associatif, nous personnalisons chaque détail." },
];

export default function EventManagementSection() {
  const { t } = useLang();
  return (
    <section id="evenements" className="sec on-navy">
      <div className="wrap events">
        <div className="events-side">
          <h2>{t("Nous gérons vos événements")}</h2>
          <a href="#contact" className="btn btn-amber">{t("Demander un devis")}</a>
        </div>
        <ul>
          {SERVICES.map((s) => <Reveal as="li" key={s.title}><h3>{t(s.title)}</h3><p>{t(s.desc)}</p></Reveal>)}
        </ul>
      </div>
    </section>
  );
}
