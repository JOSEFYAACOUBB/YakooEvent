import { Reveal } from "./scenery";
import { Flag } from "./tunisia";
import { useContent, useLang } from "./shared";

const PILLARS = [
  { title: "Sécurité absolue", desc: "Encadrement certifié, matériel homologué. Rien n'est laissé au hasard." },
  { title: "En pleine nature", desc: "Un parc forestier de 3 hectares, calme et préservé. Le cadre idéal pour vos événements." },
  { title: "Éco-responsable", desc: "Une démarche durable pour protéger la faune, la flore et les paysages qui nous entourent." },
  { title: "Adrénaline garantie", desc: "15+ activités pour vivre des moments forts en équipe." },
];

export default function About() {
  const text = useContent();
  const { t } = useLang();
  return (
    <section id="apropos" className="sec bg-white">
      <div className="wrap">
        <div className="about">
          <Reveal className="about-text">
            <p className="marhba"><Flag />{t("Marhbe bikom ! On vous attendait.")}</p>
            <h2>{t("Qu'est-ce que Yakoo Events ?")}</h2>
            <p className="lead">{text("about_mission")}</p>
            <p className="about-vision">{text("about_vision")}</p>
          </Reveal>
          <div className="about-photos">
            <Reveal kind="cut"><img src={text("about_img_1")} alt="" loading="lazy" /></Reveal>
            <Reveal kind="cut" delay={180}><img src={text("about_img_2")} alt="" loading="lazy" /></Reveal>
          </div>
        </div>
        <div className="facts">
          {PILLARS.map((p, i) => <Reveal key={p.title} delay={i * 90}><h3>{t(p.title)}</h3><p>{t(p.desc)}</p></Reveal>)}
        </div>
      </div>
    </section>
  );
}
