/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { toast } from "./i18n/toast";
import { LANGS, type SiteLang } from "../../lib/i18n";
import { LEGAL, LEGAL_FIELDS, LEGAL_TEXTS, type LegalPage } from "../../lib/legal";
import { supabase } from "../../supabaseClient";
import { Card } from "./shared";

export default function LegalTab() {
  const [saved, setSaved] = useState<Record<string, string> | null>(null);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [page, setPage] = useState<LegalPage>("mentions");
  const [lang, setLang] = useState<SiteLang>("fr");
  const load = async () => {
    const { data, error } = await supabase.from("site_content").select("key_name,content_value").like("key_name", "legal_%");
    if (error) { toast.error("Chargement impossible : " + error.message); return; }
    setSaved(Object.fromEntries((data ?? []).map((r: any) => [r.key_name, r.content_value]))); setEdits({});
  };
  useEffect(() => { load(); }, []);
  if (!saved) return <Card className="p-5"><p>Chargement...</p></Card>;

  const key = `legal_${page}_${lang}`;
  const initial = LEGAL_TEXTS[page][lang];
  const value = (k: string) => edits[k] ?? saved[k] ?? "";
  const save = async () => {
    const rows = Object.entries(edits).map(([key_name, v]) => ({
      // Un texte identique au modèle n'est pas figé : il suivra les mises à jour du site
      key_name, content_value: Object.values(LEGAL_TEXTS).some(t => Object.values(t).includes(v)) ? "" : v.trim(), description: "Pages légales",
    }));
    const { error } = await supabase.from("site_content").upsert(rows, { onConflict: "key_name" });
    if (error) { toast.error("Non enregistré : " + error.message); return; }
    toast.success("Pages légales enregistrées"); load();
  };
  const missing = LEGAL_FIELDS.filter(([k]) => !value(k).trim());
  return (
    <Card className="p-5 space-y-5">
      <div>
        <h3 className="font-semibold">Vos informations officielles</h3>
        <p className="muted mt-1">{missing.length ? "Une information vide n'est pas affichée sur le site. Complétez-les : elles sont attendues dans des mentions légales." : "Tout est rempli."}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {LEGAL_FIELDS.map(([k, label]) => <label key={k} className="a-field">{label}<input value={value(k)} maxLength={200} onChange={e => setEdits({ ...edits, [k]: e.target.value })} /></label>)}
      </div>
      <div className="flex flex-wrap gap-3">
        <label className="a-field">Page<select value={page} onChange={e => setPage(e.target.value as LegalPage)}>{Object.entries(LEGAL).map(([id, p]) => <option key={id} value={id}>{p.title}</option>)}</select></label>
        <label className="a-field">Langue<select value={lang} onChange={e => setLang(e.target.value as SiteLang)}>{LANGS.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}</select></label>
      </div>
      <label className="a-field">Texte
        <textarea rows={20} maxLength={20000} dir={lang === "ar" ? "rtl" : "ltr"} value={value(key) || initial} onChange={e => setEdits({ ...edits, [key]: e.target.value })} />
      </label>
      <p className="muted">Ces textes sont un modèle : faites-les relire par une personne qualifiée. « ## » commence un titre. Les mots entre accolades, comme {"{telephone}"}, sont remplacés automatiquement. Si vous changez le français, changez aussi les autres langues : sinon elles affichent votre texte français.</p>
      <div className="flex flex-wrap gap-3">
        <button className="a-btn a-btn-amber" disabled={!Object.keys(edits).length} onClick={save}>Enregistrer</button>
        <button className="a-btn a-btn-line" disabled={value(key) === "" || value(key) === initial} onClick={() => setEdits({ ...edits, [key]: initial })}>Revenir au modèle</button>
        <a className="a-btn a-btn-line" href={`${LEGAL[page].path}?lang=${lang}`} target="_blank" rel="noopener">Voir la page</a>
      </div>
    </Card>
  );
}
