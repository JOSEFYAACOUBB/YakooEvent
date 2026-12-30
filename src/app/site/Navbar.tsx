import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { LangFlag } from "./LangFlag";
import { ScrollSun } from "./scenery";
import { LANGS } from "../../lib/i18n";
import { useLang } from "./shared";
import logo from "../../photos/logo-crop.webp";

function LangSwitch() {
  const { lang, setLang, t } = useLang();
  return (
    <div className="langs" role="group" aria-label={t("Langue")}>
      {LANGS.map((l) => <button type="button" key={l.code} lang={l.code} aria-label={l.name} title={l.name} aria-pressed={lang === l.code} onClick={() => setLang(l.code)}><LangFlag code={l.code} /><span>{l.short}</span></button>)}
    </div>
  );
}

export default function Navbar({ links, root }: { links: { label: string; href: string }[]; root: string }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [here, setHere] = useState("");

  // La section qui passe au milieu de l'écran est soulignée dans le menu
  useEffect(() => {
    const ids = links.filter((l) => l.href.startsWith("#")).map((l) => l.href.slice(1)).join();
    const watch = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) setHere(`#${e.target.id}`);
      else setHere((now) => (now === `#${e.target.id}` ? "" : now));
    }), { rootMargin: "-45% 0px -54% 0px" });
    ids.split(",").forEach((id) => { const el = id && document.getElementById(id); if (el) watch.observe(el); });
    return () => watch.disconnect();
  }, [links.map((l) => l.href).join()]);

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
          <a href={root || "#accueil"} className="head-logo" onClick={() => setOpen(false)}><img src={logo} alt={t("Yakoo Events, accueil")} width={362} height={142} fetchPriority="high" /></a>
          <nav aria-label={t("Navigation principale")}>
            {links.map((l) => <a key={l.href} href={l.href} aria-current={here === l.href ? "location" : undefined}>{t(l.label)}</a>)}
          </nav>
          <LangSwitch />
          <a href={`${root}#reservation`} className="head-cta">{t("Réserver")}</a>
          <button type="button" className="menu-btn" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t(open ? "Fermer le menu" : "Ouvrir le menu")}>
            {open ? <X size={28} /> : <Menu size={28} />}
          </button>
        </div>
        <ScrollSun />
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
