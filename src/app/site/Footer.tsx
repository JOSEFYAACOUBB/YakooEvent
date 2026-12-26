import { MotionToggle } from "./MotionBar";
import { Facebook, Instagram, Youtube } from "lucide-react";
import logo from "../../photos/logo-light.png";
import { LEGAL } from "../../lib/legal-paths";
import { SITE_DEFAULTS } from "../../lib/siteDefaults";
import { Flag } from "./tunisia";
import { useContent, useLang } from "./shared";

export default function Footer({ links }: { links: { label: string; href: string }[] }) {
  const text = useContent();
  const { t } = useLang();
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
    <footer className="foot on-navy" style={{ background: "var(--navy-deep)" }}>
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <img src={logo} alt="Yakoo Events" className="foot-logo" />
            <p style={{ maxWidth: "38ch" }}>{text("footer_tagline")}</p>
            <div className="foot-soc">
              {socials.map(({ Icon, href, label }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}><Icon size={20} /></a>
              ))}
            </div>
          </div>
          <div>
            <h3>{t("Navigation")}</h3>
            <ul>{links.map((l) => <li key={l.href}><a href={l.href}>{t(l.label)}</a></li>)}
              <li><a href="/entreprises">{t("Entreprises")}</a></li>
              <li><a href="/ecoles">{t("Écoles et clubs")}</a></li>
            </ul>
          </div>
          <div>
            <h3>{t("Contact")}</h3>
            <ul>
              <li><a href={`tel:${phone.replace(/\s+/g, "")}`}><bdi dir="ltr">{phone}</bdi></a></li>
              <li><a href={`mailto:${email}`}><bdi dir="ltr">{email}</bdi></a></li>
              <li><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noopener noreferrer">{address}</a></li>
              <li style={{ paddingBlock: 6 }}>{t("Mar–Dim : 08h–18h")}</li>
            </ul>
          </div>
        </div>
        <div className="zellige" aria-hidden="true" />
        <div className="foot-end">
          <span>Yakoo Events {new Date().getFullYear()}</span>
          <span className="proud"><Flag label={t("Drapeau tunisien")} />{t("Fièrement tunisien")}</span>
          <span>{t("Conçu par")} <a href="https://www.linkedin.com/in/youssef-ben-yaacoub-a390b8338/" target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>Youssef Ben Yaacoub</a></span>
          <div>{Object.values(LEGAL).map(({ path, title }) => <a key={path} href={path}>{t(title)}</a>)}<MotionToggle /></div>
        </div>
      </div>
    </footer>
  );
}
