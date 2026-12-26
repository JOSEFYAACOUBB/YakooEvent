import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { ScrollRider } from "./scenery";
import { LANGS } from "../../lib/i18n";
import { useLang } from "./shared";
import logo from "../../photos/logo-crop.png";

function LangSwitch() {
  const { lang, setLang, t } = useLang();
  return (
    <div className="langs" role="group" aria-label={t("Langue")}>
      {LANGS.map((l) => <button type="button" key={l.code} lang={l.code} aria-label={l.name} title={l.name} aria-pressed={lang === l.code} onClick={() => setLang(l.code)}>{l.short}</button>)}
    </div>
  );
}

export default function Navbar({ links, root }: { links: { label: string; href: string }[]; root: string }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const wide = window.matchMedia("(min-width: 1100px)");
    const close = () => setOpen(false);
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    wide.addEventListener("change", close);
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = "";
      wide.removeEventListener("change", close);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <>
      <header className="head">
        <div className="wrap head-in">
          <a href={root || "#accueil"} className="head-logo" onClick={() => setOpen(false)}><img src={logo} alt={t("Yakoo Events, accueil")} /></a>
          <nav aria-label={t("Navigation principale")}>
            {links.map((l) => <a key={l.href} href={l.href}>{t(l.label)}</a>)}
          </nav>
          <LangSwitch />
          <a href={`${root}#reservation`} className="btn btn-amber">{t("Réserver")}</a>
          <button type="button" className="menu-btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t(open ? "Fermer le menu" : "Ouvrir le menu")}>
            {open ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>
        <ScrollRider />
      </header>
      {open && (
        <nav className="menu" aria-label={t("Menu")}>
          {links.map((l) => <a key={l.href} href={l.href} onClick={() => setOpen(false)}>{t(l.label)}</a>)}
          <a href={`${root}#reservation`} className="btn btn-navy" onClick={() => setOpen(false)}>{t("Réserver")}</a>
        </nav>
      )}
    </>
  );
}
