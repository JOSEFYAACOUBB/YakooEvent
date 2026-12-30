import { LANGS, type SiteLang, localPath, lookup, parseCustom } from "./i18n";
import { SITE_DEFAULTS } from "./siteDefaults";

export type PageHead = { path: string; title?: string; description?: string };
export const urlOf = (path: string, lang: SiteLang) => `${__SITE_URL__}${localPath(path, lang)}`;

/** Titre, description et adresses d'une page, pour Google et les réseaux sociaux. */
export function headOf(page: PageHead, lang: SiteLang, content: Record<string, string>) {
  const custom = parseCustom(content[`i18n_${lang}`]);
  const say = (text: string) => lookup(lang, text, custom) ?? text;
  return {
    title: page.title ? `${say(page.title)} | Yakoo Event` : say(content.seo_title || SITE_DEFAULTS.seo_title),
    description: say(page.description || content.seo_description || SITE_DEFAULTS.seo_description),
    canonical: urlOf(page.path, lang),
    alternates: [...LANGS.map(({ code }) => [code, urlOf(page.path, code)]), ["x-default", urlOf(page.path, "fr")]] as [string, string][],
  };
}

/** Fiche de l'entreprise, lue par Google et par les assistants IA. */
export function businessOf(content: Record<string, string>) {
  const text = (key: keyof typeof SITE_DEFAULTS) => content[key]?.trim() || SITE_DEFAULTS[key];
  const link = (key: "footer_facebook" | "footer_instagram" | "footer_youtube") => (text(key).startsWith("http") ? text(key) : SITE_DEFAULTS[key]);
  const home = `${__SITE_URL__}/`, id = `${home}#entreprise`;
  const [street, city] = text("footer_address").split(",").map((s) => s.trim());
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": `${home}#site`, url: home, name: "Yakoo Event", alternateName: ["Yakoo Events", "YakooEvent", "Yakoo", "yakooevent.tn"], inLanguage: ["fr", "en", "ar"], publisher: { "@id": id } },
      {
        "@type": "LocalBusiness", "@id": id, name: "Yakoo Events", alternateName: ["Yakoo Event", "YakooEvent", "Yakoo"],
        description: text("about_mission"), url: home, image: `${home}partage.jpg`, logo: `${home}favicon.png`,
        telephone: text("footer_phone").replace(/\s+/g, ""), email: text("footer_email").toLowerCase(),
        address: { "@type": "PostalAddress", streetAddress: street, addressLocality: city || "Tunis", addressCountry: "TN" },
        areaServed: { "@type": "Country", name: "Tunisie" },
        knowsLanguage: ["fr", "en", "ar"],
        openingHoursSpecification: { "@type": "OpeningHoursSpecification", dayOfWeek: ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: "08:00", closes: "18:00" },
        sameAs: [link("footer_facebook"), link("footer_instagram"), link("footer_youtube")],
      },
    ],
  };
}
