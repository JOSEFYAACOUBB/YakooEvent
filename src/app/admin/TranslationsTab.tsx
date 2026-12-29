/** @jsxImportSource ./i18n */
import { tr } from "./i18n";
import { useEffect, useState } from "react";
import { toast } from "./i18n/toast";
import { lookup, norm, parseCustom } from "../../lib/i18n";
import { MEALS_KEY, dishesOf, parseMeals } from "../../lib/meals";
import { SITE_DEFAULTS } from "../../lib/siteDefaults";
import { supabase } from "../../supabaseClient";
import { Card } from "./shared";

type Texts = Record<string, string>;
const CONTENT_KEYS = ["hero_title", "hero_subtitle", "hero_cta1_text", "hero_cta2_text", "about_mission", "about_vision", "footer_tagline", "footer_address", "prep_where", "prep_bring", "prep_rain", "prep_safety", "seo_title", "seo_description"];

/** Anglais et arabe des textes que l'équipe que l'équipe écrit dans l'admin, en français, en anglais ou en arabe. */
export default function TranslationsTab() {
  const [texts, setTexts] = useState<string[]>([]);
  const [fr, setFr] = useState<Texts>({});
  const [en, setEn] = useState<Texts>({});
  const [ar, setAr] = useState<Texts>({});
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [all, setAll] = useState(false);
  const [missing, setMissing] = useState<Set<string>>(new Set());

  const load = async () => {
    const [content, activities, packs, options, faq, gear, gallery] = await Promise.all([
      supabase.from("site_content").select("key_name,content_value"),
      supabase.from("activities").select("*"),
      supabase.from("packs").select("*"),
      supabase.from("booking_options").select("category,name"),
      supabase.from("faq").select("*"),
      supabase.from("materiels").select("*"),
      supabase.from("gallery").select("*"),
    ]);
    // Sans les traductions déjà enregistrées, un enregistrement les effacerait
    if (content.error) { setFailed(true); setReady(true); return; }
    const saved: Texts = Object.fromEntries((content.data || []).map((r: any) => [r.key_name, r.content_value]));
    const found: unknown[] = CONTENT_KEYS.flatMap((k) => { const v = saved[k] || SITE_DEFAULTS[k as keyof typeof SITE_DEFAULTS]; return k.startsWith("prep_") ? v.split("\n") : v; });
    for (const m of parseMeals(saved[MEALS_KEY])) found.push(...dishesOf(m));
    for (const a of (activities.data || []) as any[]) found.push(a.title, a.category, a.description, a.duration, a.min_age, ...(a.highlights || []));
    for (const p of (packs.data || []) as any[]) found.push(p.tier, p.tagline, p.badge, ...(p.description || "").split(" + "), ...(Array.isArray(p.features) ? p.features.map((f: any) => f.label) : []));
    for (const o of (options.data || []) as any[]) found.push(o.category, o.name);
    for (const f of (faq.data || []) as any[]) found.push(f.question, f.answer);
    for (const m of (gear.data || []) as any[]) found.push(m.name, m.category, m.description, m.condition, m.location);
    for (const g of (gallery.data || []) as any[]) found.push(g.outing, g.caption, g.category);
    const unique = new Map<string, string>();
    for (const t of found) if (typeof t === "string" && /\p{L}/u.test(t) && !unique.has(norm(t))) unique.set(norm(t), t.trim());
    const list = [...unique.values()];
    const cFr = parseCustom(saved.i18n_fr), cEn = parseCustom(saved.i18n_en), cAr = parseCustom(saved.i18n_ar);
    setFr(cFr); setEn(cEn); setAr(cAr); setTexts(list);
    setMissing(new Set(list.filter((t) => !lookup("fr", t, cFr) || !lookup("en", t, cEn) || !lookup("ar", t, cAr)).map(norm)));
    setFailed(false); setReady(true);
  };
  useEffect(() => { load(); }, []);

  const save = async () => {
    setSaving(true);
    const clean = (m: Texts) => JSON.stringify(Object.fromEntries(Object.entries(m).filter(([, v]) => v.trim()).map(([k, v]) => [k, v.trim()])));
    const { error } = await supabase.from("site_content").upsert([
      { key_name: "i18n_fr", content_value: clean(fr), description: "Traductions françaises" },
      { key_name: "i18n_en", content_value: clean(en), description: "Traductions anglaises" },
      { key_name: "i18n_ar", content_value: clean(ar), description: "Traductions arabes" },
    ], { onConflict: "key_name" });
    setSaving(false);
    if (error) { toast.error("Erreur lors de l'enregistrement : " + error.message); return; }
    toast.success("Traductions enregistrées");
    load();
  };

  if (!ready) return <Card className="p-5"><p className="text-sm">Chargement...</p></Card>;
  if (failed) return <Card className="p-5"><p className="text-sm">Les traductions n'ont pas pu être chargées. Rechargez la page.</p></Card>;

  const shown = all ? texts : texts.filter((t) => missing.has(norm(t)));
  const field = "w-full px-3 py-2 text-sm rounded-lg outline-none";
  const look = { background: "#EDF0F5", color: "#1B2A4A" };
  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-sm" style={{ color: "#1B2A4A" }}>Français, anglais et arabe</h3>
          <p className="text-xs mt-1" style={{ color: "#56637F" }}>
            {missing.size ? `${missing.size} texte${missing.size > 1 ? "s" : ""} à traduire. Sans traduction, le site affiche le texte tel que vous l'avez écrit.` : "Tout est traduit."}
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm" style={{ color: "#1B2A4A" }}>
          <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />Afficher tous les textes
        </label>
      </div>
      {shown.map((t) => {
        const k = norm(t);
        const rows = t.length > 70 ? 4 : 1;
        return (
          <div key={k} className="grid gap-2 md:grid-cols-4 py-3 border-t" style={{ borderColor: "rgba(27,42,74,0.1)" }}>
            <p translate="no" className="text-sm" style={{ color: "#1B2A4A" }}>{t}</p>
            <textarea translate="no" aria-label={tr(`Français : ${t}`)} rows={rows} className={field} style={look} placeholder={tr(lookup("fr", t) ? "Déjà en français" : "Français")} value={fr[k] || ""} onChange={(e) => setFr({ ...fr, [k]: e.target.value })} />
            <textarea translate="no" aria-label={tr(`Anglais : ${t}`)} rows={rows} className={field} style={look} placeholder={lookup("en", t) || tr("Anglais")} value={en[k] || ""} onChange={(e) => setEn({ ...en, [k]: e.target.value })} />
            <textarea translate="no" aria-label={tr(`Arabe : ${t}`)} rows={rows} dir="rtl" className={field} style={look} placeholder={lookup("ar", t) || "العربية"} value={ar[k] || ""} onChange={(e) => setAr({ ...ar, [k]: e.target.value })} />
          </div>
        );
      })}
      {shown.length > 0 && (
        <button onClick={save} disabled={saving} className="w-full py-2.5 text-sm font-semibold rounded-lg" style={{ background: "#F5A623", color: "#1B2A4A" }}>
          {saving ? "Enregistrement..." : "Enregistrer les traductions"}
        </button>
      )}
    </Card>
  );
}
