import { sized } from "../../lib/photo";
import { Reveal } from "./scenery";
import { Flag } from "./tunisia";
import { useContent, useLang } from "./shared";

const PILLARS = [
  { title: "Sécurité absolue", desc: "Encadrement certifié, matériel homologué. Rien n'est laissé au hasard." },
  { title: "En pleine nature", desc: "Un parc forestier de 3 hectares, calme et préservé. Le cadre idéal pour vos événements." },
  { title: "Éco-responsable", desc: "Une démarche durable pour protéger la faune, la flore et les paysages qui nous entourent." },
  { title: "Adrénaline garantie", desc: "15+ activités pour vivre des moments forts en équipe." },
];

const N = "#1B2A4A", A = "#F5A623", F = "#6C7BA0";
/** Un petit dessin par promesse : casque, sapins, pousse, poulie. */
const ICONS = [
  <><path d="M12 42 a24 24 0 0 1 48 0 Z" fill={A} /><path d="M30 19 h12 V42 H30 Z" fill={N} /><path d="M6 42 H66 V49 H6 Z" fill={N} /><path d="M18 49 Q22 64 36 65 Q50 64 54 49" fill="none" stroke={F} strokeWidth="4" /></>,
  <><circle cx="54" cy="20" r="10" fill={A} /><path d="M24 8 L42 38 H34 L46 58 H2 L14 38 H6 Z" fill={N} /><path d="M52 30 L64 50 H59 L68 62 H36 L45 50 H40 Z" fill={F} /><path d="M24 56 V68 M52 60 V68" stroke={N} strokeWidth="5" /></>,
  <><path d="M36 64 V34" stroke={N} strokeWidth="5" strokeLinecap="round" /><path d="M36 38 C12 38 8 22 8 10 C26 10 36 20 36 38 Z" fill={A} /><path d="M36 48 C36 32 46 24 64 24 C64 40 54 48 36 48 Z" fill={F} /><path d="M10 65 Q36 54 62 65" fill="none" stroke={N} strokeWidth="5" strokeLinecap="round" /></>,
  <><path d="M2 12 L70 24" stroke={N} strokeWidth="4" strokeLinecap="round" /><circle cx="30" cy="17" r="8" fill={A} stroke={N} strokeWidth="4" /><circle cx="48" cy="20" r="8" fill={A} stroke={N} strokeWidth="4" /><path d="M39 19 V36" stroke={N} strokeWidth="5" /><path d="M24 36 H54 L39 66 Z" fill="none" stroke={F} strokeWidth="6" strokeLinejoin="round" /></>,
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
            <Reveal kind="cut"><img src={sized(text("about_img_1"), 800)} alt="" loading="lazy" /></Reveal>
            <Reveal kind="cut" delay={180}><img src={sized(text("about_img_2"), 500)} alt="" loading="lazy" /></Reveal>
          </div>
        </div>
        <div className="facts">
          {PILLARS.map((p, i) => <Reveal key={p.title} delay={i * 90}><svg viewBox="0 0 72 72" aria-hidden="true">{ICONS[i]}</svg><h3>{t(p.title)}</h3><p>{t(p.desc)}</p></Reveal>)}
        </div>
      </div>
    </section>
  );
}
