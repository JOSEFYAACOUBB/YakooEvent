import { useContext } from "react";
import { ltr } from "../../lib/i18n";
import { LEGAL, LEGAL_TEXTS, type LegalPage as Id } from "../../lib/legal";
import Shell from "./Shell";
import { ContentContext, useContent, useLang } from "./shared";

function LegalText({ id }: { id: Id }) {
  const { lang, t } = useLang();
  const text = useContent();
  const saved = useContext(ContentContext);
  // Un texte modifié seulement en français s'affiche en français plutôt qu'une traduction dépassée
  const own = saved[`legal_${id}_${lang}`]?.trim();
  const french = !own && lang !== "fr" ? saved[`legal_${id}_fr`]?.trim() : "";
  const body = own || french || LEGAL_TEXTS[id][lang];
  const iso = (s: string) => (lang === "ar" && !french ? ltr(s) : s);
  const values: Record<string, string> = {
    societe: saved.legal_company, matricule: saved.legal_tax_id && iso(saved.legal_tax_id), responsable: saved.legal_manager,
    adresse: text("footer_address"), telephone: iso(text("footer_phone")), email: iso(text("footer_email")),
  };
  const lines = body.split("\n").map((l) => l.trim())
    .filter((l) => l && ![...l.matchAll(/\{(\w+)\}/g)].some(([, name]) => !values[name]?.trim()))
    .map((l) => l.replace(/\{(\w+)\}/g, (_, name) => values[name]));
  return (
    <article className="sec bg-white">
      <div className="wrap legal" {...(french ? { lang: "fr", dir: "ltr" } : {})}>
        <h1>{t(LEGAL[id].title === "CGV" ? "Conditions de vente" : LEGAL[id].title)}</h1>
        {lines.map((l, i) => (l.startsWith("## ") ? <h2 key={i}>{l.slice(3)}</h2> : <p key={i}>{l}</p>))}
      </div>
    </article>
  );
}

export default function LegalPage({ id }: { id: Id }) {
  return <Shell path={LEGAL[id].path} page="Pages légales" title={LEGAL[id].title === "CGV" ? "Conditions de vente" : LEGAL[id].title}><LegalText id={id} /></Shell>;
}
