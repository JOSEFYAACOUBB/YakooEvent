/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { uploadImage } from "../../lib/images";
import { sized } from "../../lib/photo";
import { toast } from "./i18n/toast";
import { MEALS, MEALS_KEY, type MealInfo, parseMeals } from "../../lib/meals";
import { supabase } from "../../supabaseClient";
import { Card } from "./shared";

export default function MealsTab() {
  const [meals, setMeals] = useState<MealInfo[] | null>(null);
  const [dirty, setDirty] = useState(false);
  const [sending, setSending] = useState<number | null>(null);
  useEffect(() => {
    supabase.from("site_content").select("key_name,content_value").eq("key_name", MEALS_KEY).then(({ data, error }) => {
      if (error) { toast.error("Chargement impossible : " + error.message); return; }
      setMeals(parseMeals((data as any[])?.find(r => r.key_name === MEALS_KEY)?.content_value));
    });
  }, []);
  if (!meals) return <Card className="p-5"><p>Chargement...</p></Card>;

  const edit = (i: number, change: Partial<MealInfo>) => { setMeals(now => now!.map((m, n) => n === i ? { ...m, ...change } : m)); setDirty(true); };
  const addPhoto = async (i: number, file: File) => {
    setSending(i);
    try { edit(i, { photo: await uploadImage(file, "site") }); toast.success("Photo ajoutée, pensez à enregistrer"); }
    catch (e: any) { toast.error("Photo non envoyée : " + e.message); }
    setSending(null);
  };
  const save = async () => {
    const { error } = await supabase.from("site_content").upsert([{ key_name: MEALS_KEY, content_value: JSON.stringify(parseMeals(JSON.stringify(meals))), description: "Carte des repas" }], { onConflict: "key_name" });
    if (error) { toast.error("Non enregistré : " + error.message); return; }
    setDirty(false); toast.success("Carte des repas enregistrée");
  };
  return (
    <Card className="p-5 space-y-5">
      <div>
        <h3 className="font-semibold">Carte des repas</h3>
        <p className="muted mt-1">Un plat par ligne. Dès qu'une formule a ses plats, vos clients peuvent télécharger la carte en PDF. Ajoutez la traduction des plats dans l'onglet Traductions.</p>
      </div>
      <div className="meal-forms">
        {MEALS.map((m, i) => (
          <fieldset key={m.title}>
            <legend>{m.title}</legend>
            <div className="meal-photo">
              {meals[i].photo && <img src={sized(meals[i].photo, 500)} alt="" />}
              <label className="a-btn a-btn-line"><ImagePlus size={16} /> {sending === i ? "Envoi..." : meals[i].photo ? "Changer la photo" : "Ajouter une photo"}
                <input type="file" accept="image/*" className="sr-only" disabled={sending !== null} onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; if (f) addPhoto(i, f); }} />
              </label>
              {meals[i].photo && <button type="button" className="a-btn a-btn-line" onClick={() => edit(i, { photo: "" })}><Trash2 size={16} /> Retirer</button>}
            </div>
            <label className="a-field">Plats et boissons<textarea translate="no" dir="auto" rows={6} maxLength={1200} value={meals[i].dishes} onChange={e => edit(i, { dishes: e.target.value })} /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="a-field">Prix par personne (TND)<input type="number" min={0} step="any" value={meals[i].price} onChange={e => edit(i, { price: e.target.value })} /></label>
              <label className="a-field">Minimum de personnes<input type="number" min={0} step={1} value={meals[i].min} onChange={e => edit(i, { min: e.target.value })} /></label>
            </div>
          </fieldset>
        ))}
      </div>
      <p className="muted">Sans prix, le site affiche « Prix sur demande ».</p>
      <div className="flex flex-wrap gap-3">
        <button className="a-btn a-btn-amber" disabled={!dirty || sending !== null} onClick={save}>Enregistrer</button>
        <a className="a-btn a-btn-line" href="/repas" target="_blank" rel="noopener">Voir la page</a>
      </div>
    </Card>
  );
}
