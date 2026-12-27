/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { toast } from "./i18n/toast";
import { SITE_DEFAULTS } from "../../lib/siteDefaults";
import { supabase } from "../../supabaseClient";
import { Card } from "./shared";

const FIELDS = [["prep_where", "Venir au parc", 4], ["prep_bring", "Dans le sac", 8], ["prep_rain", "S'il pleut", 4], ["prep_safety", "En sécurité", 6]] as const;

export default function PrepareTab() {
  const [saved, setSaved] = useState<Record<string, string> | null>(null);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const load = async () => {
    const { data, error } = await supabase.from("site_content").select("key_name,content_value").in("key_name", ["arrival_time", ...FIELDS.map(([k]) => k)]);
    if (error) { toast.error("Chargement impossible : " + error.message); return; }
    setSaved(Object.fromEntries((data ?? []).map((r: any) => [r.key_name, r.content_value]))); setEdits({});
  };
  useEffect(() => { load(); }, []);
  if (!saved) return <Card className="p-5"><p>Chargement...</p></Card>;

  const save = async () => {
    const rows = Object.entries(edits).map(([key_name, v]) => ({
      // Un texte identique au modèle n'est pas figé
      key_name, content_value: v.trim() === (SITE_DEFAULTS as Record<string, string>)[key_name] ? "" : v.trim(), description: "Préparer sa journée",
    }));
    const { error } = await supabase.from("site_content").upsert(rows, { onConflict: "key_name" });
    if (error) { toast.error("Non enregistré : " + error.message); return; }
    toast.success("Page « Préparer » enregistrée"); load();
  };
  return (
    <Card className="p-5 space-y-5">
      <div>
        <h3 className="font-semibold">Page « Préparez votre journée »</h3>
        <p className="muted mt-1">Une phrase par ligne. Ajoutez la traduction d'une nouvelle phrase dans l'onglet Traductions.</p>
      </div>
      <label className="a-field">Heure d'arrivée habituelle
        <input type="time" value={edits.arrival_time ?? saved.arrival_time ?? ""} onChange={e => setEdits({ ...edits, arrival_time: e.target.value })} style={{ maxWidth: 180 }} />
        <span className="muted">Utilisée dans l'email de rappel quand la réservation n'a pas sa propre heure. Vide : l'email n'indique pas d'heure.</span>
      </label>
      {FIELDS.map(([k, label, rows]) => (
        <label key={k} className="a-field">{label}<textarea translate="no" dir="auto" rows={rows} maxLength={3000} value={edits[k] ?? (saved[k] || SITE_DEFAULTS[k])} onChange={e => setEdits({ ...edits, [k]: e.target.value })} /></label>
      ))}
      <div className="flex flex-wrap gap-3">
        <button className="a-btn a-btn-amber" disabled={!Object.keys(edits).length} onClick={save}>Enregistrer</button>
        <a className="a-btn a-btn-line" href="/preparer" target="_blank" rel="noopener">Voir la page</a>
      </div>
    </Card>
  );
}
