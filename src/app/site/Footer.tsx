import { Facebook, Instagram, Youtube } from "lucide-react";
import logo from "../../photos/logo-crop.webp";
import { LEGAL } from "../../lib/legal-paths";
import { SITE_DEFAULTS } from "../../lib/siteDefaults";
import { usePastPhotos } from "./Gallery";
import { MotionToggle } from "./MotionBar";
import { Flag } from "./tunisia";
import { useContent, useLang } from "./shared";

export default function Footer({ links, root }: { links: { label: string; href: string }[]; root: string }) {
  const text = useContent();
  const { t, to } = useLang();
  const past = usePastPhotos();
  const phone = text("footer_phone");
  const email = text("footer_email");
  const address = text("footer_address");

  // Une adresse incomplète (sans http) renvoie vers la page officielle
  const social = (key: "footer_facebook" | "footer_instagram" | "footer_youtube") =>
    text(key).startsWith("http") ? text(key) : SITE_DEFAULTS[key];
  const socials = [
    { Icon: Facebook, href: social("footer_facebook"), label: "Facebook" },
    { Icon: Instagram, href: social("footer_instagram"), label: "Instagram" },
    { Icon: Youtube, href: social("footer_youtube"), label: "YouTube" },
  ];

  return (
    <footer className="foot on-navy">
      <div className="wrap foot-top">
        <div>
          <p className="foot-say">{text("footer_tagline")}</p>
          <a href={`${root}#reservation`} className="btn btn-amber">{t("Réserver")}</a>
        </div>
        <address>
          <a className="foot-tel" href={`tel:${phone.replace(/\s+/g, "")}`}><bdi dir="ltr">{phone}</bdi></a>
          <a href={`mailto:${email}`}><bdi dir="ltr">{email}</bdi></a>
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noopener noreferrer">{address}</a>
          <span>{t("Mar–Dim : 08h–18h")}</span>
        </address>
      </div>
      <div className="zellige" aria-hidden="true" />
      <div className="foot-bar">
        <div className="wrap">
          <a href={root || "#accueil"} className="foot-brand"><img src={logo} alt={t("Yakoo Events, accueil")} width={362} height={142} loading="lazy" /></a>
          <nav aria-label={t("Navigation")}>
            {links.map((l) => <a key={l.href} href={l.href}>{t(l.label)}</a>)}
            {past.length > 0 && <a href={`${root}#photos`}>{t("Nos événements passés")}</a>}
            <a href={to("/entreprises")}>{t("Entreprises")}</a>
            <a href={to("/ecoles")}>{t("Écoles et clubs")}</a>
            <a href={to("/preparer")}>{t("Préparer ma journée")}</a>
            <a href={to("/suivi")}>{t("Suivre ma réservation")}</a>
          </nav>
          <div className="foot-soc">
            {socials.map(({ Icon, href, label }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}><Icon size={20} /></a>
            ))}
          </div>
        </div>
      </div>
      <div className="wrap foot-end">
        <span>Yakoo Events {new Date().getFullYear()}</span>
        <span className="proud"><Flag label={t("Drapeau tunisien")} />{t("Fièrement tunisien")}</span>
        <span>{t("Conçu par")} <a href="https://www.linkedin.com/in/youssef-ben-yaacoub-a390b8338/" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>Youssef Ben Yaacoub</a></span>
        <div>{Object.values(LEGAL).map(({ path, title }) => <a key={path} href={to(path)}>{t(title)}</a>)}<MotionToggle /></div>
      </div>
    </footer>
  );
}
