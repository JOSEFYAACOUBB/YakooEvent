import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { ArrowUp } from "lucide-react";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/alexandria/wght.css";
import "../styles/site.css";
import { LANGS, type SiteLang, initialLang, lookup, parseCustom, rememberLang } from "../lib/i18n";
import { SITE_DEFAULTS } from "../lib/siteDefaults";
import { supabase } from "../supabaseClient";
import Aperture from "./site/Aperture";
import About from "./site/About";
import Activities from "./site/Activities";
import Contact from "./site/Contact";
import EquipmentShowcaseSection from "./site/EquipmentShowcaseSection";
import EventManagementSection from "./site/EventManagementSection";
import FAQ from "./site/FAQ";
import Footer from "./site/Footer";
import Hero from "./site/Hero";
import Navbar from "./site/Navbar";
import Packs from "./site/Packs";
import Reservation from "./site/Reservation";
import Testimonials from "./site/Testimonials";
import TransitionNatureQuote from "./site/TransitionNatureQuote";
import { Crest, Dunes, Forest, NightCamp, River } from "./site/scenery";
import { RopeBridge, Sky } from "./site/world";
import { ContentContext, LangContext, NAV_LINKS } from "./site/shared";

export default function App() {
  const [content, setContent] = useState<Record<string, string>>({});
  const [lang, setLangState] = useState<SiteLang>(initialLang);
  const custom = useMemo(() => (lang === "fr" ? {} : parseCustom(content[`i18n_${lang}`])), [lang, content]);
  const language = useMemo(() => ({ lang, custom, setLang: (next: SiteLang) => { rememberLang(next); setLangState(next); } }), [lang, custom]);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [hasEquipment, setHasEquipment] = useState(false);
  const links = NAV_LINKS.filter((l) => hasEquipment || l.href !== "#equipements");

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const { data, error } = await supabase.from('site_content').select('*');
        if (!error && data) {
          const map: Record<string, string> = {};
          data.forEach((row: any) => {
            map[row.key_name] = row.content_value;
          });
          setContent(map);
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchContent();
  }, []);

  // Langue, sens de lecture et référencement
  useLayoutEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "ar" ? "rtl" : "ltr";
    return () => { html.lang = "fr"; html.dir = "ltr"; };
  }, [lang]);
  useEffect(() => {
    const seo = (key: "seo_title" | "seo_description") => {
      const text = content[key] || SITE_DEFAULTS[key];
      return lookup(lang, text, custom) ?? text;
    };
    document.title = seo("seo_title");
    document.querySelector('meta[name="description"]')?.setAttribute("content", seo("seo_description"));
  }, [lang, custom, content]);
  useEffect(() => {
    const urlOf = (code: SiteLang) => `${__SITE_URL__}/${code === "fr" ? "" : `?lang=${code}`}`;
    const add = (rel: string, href: string, hreflang?: string) => {
      const link = document.createElement("link");
      link.rel = rel;
      link.href = href;
      if (hreflang) link.hreflang = hreflang;
      document.head.appendChild(link);
      return link;
    };
    const links = [
      add("canonical", urlOf(lang)),
      ...LANGS.map(({ code }) => add("alternate", urlOf(code), code)),
      add("alternate", urlOf("fr"), "x-default"),
    ];
    return () => links.forEach((l) => l.remove());
  }, [lang]);

  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > window.innerHeight * 3);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <LangContext.Provider value={language}>
    <ContentContext.Provider value={content}>
      <div className="site" id="haut">
        <Navbar links={links} />
        <main>
          <Hero />
          <Aperture />
          <Crest to="#fff" back="#F5A623" />
          <About />
          <RopeBridge />
          <Activities />
          <River from="#FFF1D6" to="#fff" />
          <EquipmentShowcaseSection onLoaded={(n) => setHasEquipment(n > 0)} />
          <Forest from="#fff" />
          <EventManagementSection />
          <Crest to="#F8F8F8" back="#6C7BA0" shape={1} />
          <Packs />
          <Dunes from="#F8F8F8" />
          <Reservation />
          <Sky />
          <Testimonials />
          <TransitionNatureQuote />
          <FAQ />
          <Forest from="#fff" />
          <Contact />
          <NightCamp />
        </main>
        <Footer links={links} />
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
