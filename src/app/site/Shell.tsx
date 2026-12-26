import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { ArrowUp } from "lucide-react";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/alexandria/wght.css";
import "../../styles/site.css";
import { LANGS, type SiteLang, initialLang, lookup, parseCustom, rememberLang } from "../../lib/i18n";
import { SITE_DEFAULTS } from "../../lib/siteDefaults";
import { track, trackPage } from "../../lib/track";
import { supabase } from "../../supabaseClient";
import Footer from "./Footer";
import Navbar from "./Navbar";
import { WhatsAppButton } from "./WhatsApp";
import { ContentContext, LangContext, NAV_LINKS } from "./shared";

type Props = {
  /** Adresse de la page, « / » pour l'accueil. */
  path: string;
  /** Nom dans les statistiques. */
  page: string;
  /** Titre et description pour Google, en français. Par défaut : ceux de l'admin. */
  title?: string;
  description?: string;
  whatsapp?: string;
  hasEquipment?: boolean;
  children: React.ReactNode;
};

/** Cadre commun à toutes les pages du site : langue, contenus, menu, pied de page. */
export default function Shell({ path, page, title, description, whatsapp = "Bonjour Yakoo Events, j'ai une question sur vos activités.", hasEquipment = false, children }: Props) {
  const home = path === "/";
  const [content, setContent] = useState<Record<string, string>>({});
  const [lang, setLangState] = useState<SiteLang>(initialLang);
  const custom = useMemo(() => (lang === "fr" ? {} : parseCustom(content[`i18n_${lang}`])), [lang, content]);
  const language = useMemo(() => ({ lang, custom, setLang: (next: SiteLang) => { rememberLang(next); setLangState(next); } }), [lang, custom]);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const links = NAV_LINKS.filter((l) => hasEquipment || l.href !== "#equipements").map((l) => ({ ...l, href: home ? l.href : `/${l.href}` }));

  useEffect(() => {
    supabase.from("site_content").select("*").then(({ data, error }) => {
      if (error) { console.error(error); return; }
      setContent(Object.fromEntries((data ?? []).map((row: any) => [row.key_name, row.content_value])));
    });
  }, []);

  // Langue, sens de lecture et référencement
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "ar" ? "rtl" : "ltr";
    return () => { html.lang = "fr"; html.dir = "ltr"; };
  }, [lang]);
  useEffect(() => {
    const seo = (text: string) => lookup(lang, text, custom) ?? text;
    document.title = title ? `${seo(title)} | Yakoo Events` : seo(content.seo_title || SITE_DEFAULTS.seo_title);
    document.querySelector('meta[name="description"]')?.setAttribute("content", seo(description || content.seo_description || SITE_DEFAULTS.seo_description));
  }, [lang, custom, content, title, description]);
  useEffect(() => {
    const urlOf = (code: SiteLang) => `${__SITE_URL__}${path}${code === "fr" ? "" : `?lang=${code}`}`;
    const add = (rel: string, href: string, hreflang?: string) => {
      const link = document.createElement("link");
      link.rel = rel;
      link.href = href;
      if (hreflang) link.hreflang = hreflang;
      document.head.appendChild(link);
      return link;
    };
    const tags = [
      add("canonical", urlOf(lang)),
      ...LANGS.map(({ code }) => add("alternate", urlOf(code), code)),
      add("alternate", urlOf("fr"), "x-default"),
    ];
    return () => tags.forEach((l) => l.remove());
  }, [lang, path]);

  // Statistiques : page vue, et clics pour appeler ou écrire
  useEffect(() => {
    trackPage(page, lang);
    const onClick = (e: MouseEvent) => {
      const href = (e.target as Element).closest?.("a")?.getAttribute("href") ?? "";
      if (href.startsWith("tel:")) track("click", "Appel");
      // « wa.me/?text » partage avec le groupe : ce n'est pas un message pour Yakoo
      if (/^https:\/\/wa\.me\/\d/.test(href)) track("click", "WhatsApp");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [page]);

  // Arrivée sur « /#packs » : on garde la section en place pendant que le contenu se charge
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id || !home) return;
    const place = () => document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
    const watch = new ResizeObserver(place);
    const stop = () => { watch.disconnect(); window.clearTimeout(timer); gestures.forEach((g) => window.removeEventListener(g, stop)); };
    const gestures = ["wheel", "touchstart", "keydown", "mousedown"];
    const timer = window.setTimeout(stop, 4000);
    gestures.forEach((g) => window.addEventListener(g, stop, { passive: true }));
    watch.observe(document.body);
    return stop;
  }, [home]);

  // Téléphone et tablette : rien ne flotte au-dessus d'un formulaire
  useEffect(() => {
    const visible = new Set<Element>();
    const html = document.documentElement;
    const watch = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? visible.add(e.target) : visible.delete(e.target)));
      html.classList.toggle("at-form", visible.size > 0);
    }, { rootMargin: "-30% 0px 0px 0px" });
    document.querySelectorAll(".site .panel").forEach((p) => watch.observe(p));
    return () => { watch.disconnect(); html.classList.remove("at-form"); };
  }, [path]);

  useEffect(() => {
    let last = window.scrollY;
    const handleScroll = () => {
      const y = window.scrollY;
      setShowBackToTop(y > window.innerHeight * 3);
      // Téléphone : WhatsApp s'efface quand on descend pour lire, et revient dès qu'on remonte
      if (Math.abs(y - last) < 12) return;
      const end = y + window.innerHeight > document.documentElement.scrollHeight - 80;
      document.documentElement.classList.toggle("reading", y > last && y > 200 && !end);
      last = y;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => { window.removeEventListener("scroll", handleScroll); document.documentElement.classList.remove("reading"); };
  }, []);

  return (
    <LangContext.Provider value={language}>
      <ContentContext.Provider value={content}>
        <div className="site" id="haut">
          <Navbar links={links} root={home ? "" : "/"} />
          <main>{children}</main>
          <Footer links={links} />
          <WhatsAppButton message={whatsapp} />
          {showBackToTop && (
            <button type="button" className="to-top" aria-label={lookup(lang, "Revenir en haut")} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
              <ArrowUp size={22} />
            </button>
          )}
        </div>
      </ContentContext.Provider>
    </LangContext.Provider>
  );
}
