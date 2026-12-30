import { renderToString } from "react-dom/server";
import { businessOf, headOf, type PageHead } from "./lib/head";
import type { SiteLang } from "./lib/i18n";
import { contentOf, type Snapshot } from "./lib/snapshot";
import { SITE_DEFAULTS } from "./lib/siteDefaults";
import { calm } from "./app/site/shared";
import { PAGES } from "./pages";

/** Pages écrites à l'avance. Le suivi est privé et dépend du lien : il reste à part. */
export const PATHS = Object.keys(PAGES).filter((p) => p !== "/suivi");
export { businessOf, contentOf };
export { LANGS, localPath } from "./lib/i18n";
export const SITE_URL = __SITE_URL__;

/** Page complète et ses balises. scripts/prerender.mjs a déjà réglé l'adresse, donc la langue. */
export async function render(path: string, lang: SiteLang, data: Snapshot) {
  const seen = globalThis as { __HEAD__?: PageHead };
  seen.__HEAD__ = undefined;
  const Page = await PAGES[path]();
  const html = renderToString(<Page />);
  return { html, head: headOf(seen.__HEAD__ ?? { path }, lang, contentOf(data.site_content)) };
}

/** Résumé du site pour les assistants IA (llmstxt.org). */
export function llms(data: Snapshot) {
  const content = contentOf(data.site_content);
  const text = (key: keyof typeof SITE_DEFAULTS) => (content[key]?.trim() || SITE_DEFAULTS[key]).replace(/\s*\n\s*/g, " ");
  const names = [...new Map((data.activities ?? []).map((a) => [calm(a.title).toLowerCase(), calm(a.title)])).values()];
  const url = (p: string) => `${__SITE_URL__}${p}`;
  return `# Yakoo Event

> Yakoo Event (aussi écrit Yakoo Events) est une agence événementielle tunisienne : activités de plein air, team building, sorties scolaires, anniversaires, camping et repas de groupe.

${text("about_mission")}

- Adresse : ${text("footer_address")}
- Téléphone et WhatsApp : ${text("footer_phone")}
- Email : ${text("footer_email").toLowerCase()}
- Horaires : du mardi au dimanche, de 8h à 18h. Fermé le lundi.
- Langues du site : français, anglais (/en) et arabe (/ar)

## Réserver

Le formulaire est sur la page d'accueil. Le visiteur choisit ses activités, le nombre de personnes et la date, puis laisse son nom, son téléphone et son email. L'envoi est une demande : l'équipe rappelle sous 24h pour confirmer. Un assistant peut préparer la demande, mais c'est toujours la personne qui l'envoie.

- [Faire une réservation](${url("/#reservation")}): formulaire en trois étapes
- [Poser une question](${url("/#contact")}): formulaire de contact, téléphone et WhatsApp

## Pages

- [Accueil](${url("/")}): activités, équipements, événements, packs et avis
- [Entreprises](${url("/entreprises")}): team building et séminaires, demande de devis
- [Écoles et clubs](${url("/ecoles")}): sorties scolaires, demande de devis
- [Carte des repas](${url("/repas")}): petit-déjeuner, pause-café, déjeuner et repas de groupe
- [Préparer sa journée](${url("/preparer")}): itinéraire, sac, météo et sécurité

## Activités

${names.length ? names.map((n) => `- ${n}`).join("\n") : "- Voir la page d'accueil"}

## Optionnel

- [Mentions légales](${url("/mentions-legales")})
- [Confidentialité](${url("/confidentialite")})
- [Conditions de vente](${url("/cgv")})
`;
}
