/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from "lucide-react";
import { toast } from "./i18n/toast";
import { uploadImage } from "../../lib/images";
import { sized } from "../../lib/photo";
import { supabase } from "../../supabaseClient";
import { Card, confirmAction, must } from "./shared";

type Photo = { id: number; image: string; caption: string; category: string; display_order: number; outing?: string; outing_date?: string | null };
// « Team building » et « Écoles » alimentent aussi les pages Entreprises et Écoles ; « Repas », la section repas
const CATEGORIES = ["Team building", "Écoles", "Familles et amis", "Camping", "Repas"];

export default function GalleryPage() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [progress, setProgress] = useState("");
  const [canGroup, setCanGroup] = useState(true);
  const [outing, setOuting] = useState("");
  const [date, setDate] = useState("");

  const load = async () => {
    const probe = await supabase.from("gallery").select("outing,outing_date").limit(1);
    setCanGroup(!probe.error);
    const { data, error } = await supabase.from("gallery").select("*").order("display_order").order("id", { ascending: false });
    setFailed(error ? error.message : "");
    setPhotos((data ?? []) as Photo[]);
    setReady(true);
  };
  useEffect(() => { load(); }, []);

  const add = async (files: File[], to: Pick<Photo, "category" | "outing" | "outing_date">) => {
    let first = Math.min(0, ...photos.map(p => p.display_order));
    const errors: string[] = [];
    for (const [i, file] of files.entries()) {
      setProgress(`Envoi ${i + 1} / ${files.length}...`);
      try {
        const image = await uploadImage(file, "gallery");
        await must(supabase.from("gallery").insert([{ image, caption: "", display_order: --first, category: to.category, ...(canGroup ? { outing: to.outing?.trim() ?? "", outing_date: to.outing_date || null } : {}) }]));
      } catch (e: any) { errors.push(`${file.name} : ${e.message}`); }
    }
    setProgress("");
    if (errors.length) toast.error(`${errors.length} photo(s) non ajoutée(s). ${errors[0]}`);
    if (errors.length < files.length) toast.success(`${files.length - errors.length} photo(s) en ligne`);
    load();
  };
  const change = async (id: number, fields: Partial<Photo>) => {
    try { await must(supabase.from("gallery").update(fields).eq("id", id)); toast.success("Photo enregistrée"); }
    catch (e: any) { toast.error("Modification non enregistrée : " + e.message); load(); }
  };
  const edit = (id: number, fields: Partial<Photo>) => setPhotos(prev => prev.map(p => p.id === id ? { ...p, ...fields } : p));
  const move = async (group: Photo[], k: number, by: number) => {
    const next = [...photos];
    const i = next.indexOf(group[k]), j = next.indexOf(group[k + by]);
    [next[i], next[j]] = [next[j], next[i]];
    const changed = next.map((p, k) => ({ ...p, display_order: k + 1 }));
    const before = new Map(photos.map(p => [p.id, p.display_order]));
    setPhotos(changed);
    try { for (const p of changed) if (before.get(p.id) !== p.display_order) await must(supabase.from("gallery").update({ display_order: p.display_order }).eq("id", p.id)); }
    catch (e: any) { toast.error("Ordre non enregistré : " + e.message); load(); }
  };
  // Nom, date ou type d'une rencontre : appliqués à toutes ses photos
  const changeOuting = async (group: Photo[], fields: Partial<Photo>) => {
    try { await must(supabase.from("gallery").update(fields).in("id", group.map(p => p.id))); toast.success("Rencontre enregistrée"); }
    catch (e: any) { toast.error("Modification non enregistrée : " + e.message); }
    load();
  };
  const remove = async (id: number) => {
    if (!await confirmAction("Retirer cette photo du site ?", "Retirer")) return;
    try { await must(supabase.from("gallery").delete().eq("id", id)); setPhotos(prev => prev.filter(p => p.id !== id)); toast.success("Photo retirée du site"); }
    catch (e: any) { toast.error("Suppression impossible : " + e.message); }
  };

  if (!ready) return <Card className="p-5"><p>Chargement...</p></Card>;
  if (failed) return <Card className="p-5"><p><strong>La galerie n'est pas encore disponible.</strong> Exécutez site_features.sql dans Supabase, puis rechargez cette page. ({failed})</p></Card>;
  const groups = new Map<string, Photo[]>();
  for (const p of photos) { const k = p.outing ? `${p.outing}|${p.outing_date ?? ""}` : ""; groups.set(k, [...(groups.get(k) ?? []), p]); }
  const sorted = [...groups.entries()].sort(([a, x], [b, y]) => (a ? 0 : 1) - (b ? 0 : 1) || (y[0].outing_date ?? "").localeCompare(x[0].outing_date ?? ""));
  const picker = (text: string, look: string, to: Pick<Photo, "category" | "outing" | "outing_date">) => (
    <label className={`a-btn ${look}`} style={{ cursor: "pointer" }} aria-disabled={!!progress}>
      <ImagePlus size={18} />{progress || text}
      <input type="file" accept="image/*" multiple disabled={!!progress} className="sr-only" onChange={e => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) add(files, to); }} />
    </label>
  );
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="flex flex-wrap items-end gap-3">
          {canGroup && <label className="a-field">Nom de la rencontre<input maxLength={80} placeholder="Ex. : Journée du lycée Carnot" value={outing} onChange={e => setOuting(e.target.value)} /></label>}
          {canGroup && <label className="a-field">Date<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>}
          <label className="a-field">Type de groupe<select value={category} onChange={e => setCategory(e.target.value)}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
          {picker("Ajouter des photos", "a-btn-amber", { category, outing, outing_date: date })}
        </div>
        {canGroup
          ? <p className="muted mt-3">Donnez un nom à la rencontre pour réunir ses photos dans un album. Sans nom, les photos s'affichent seules.</p>
          : <p className="mt-3"><strong>Pour classer les photos par rencontre,</strong> exécutez gallery_outings.sql dans Supabase, puis rechargez cette page.</p>}
        <p className="muted mt-3">Choisissez « Repas » pour les photos où l'on mange : elles apparaissent aussi dans la section repas du site.</p>
        <p className="muted mt-3">Publiez seulement les photos de personnes qui ont donné leur accord. Pour les enfants, il faut celui des parents.</p>
      </Card>
      {photos.length === 0 && <Card className="p-8 text-center"><p>Aucune photo. La section apparaîtra sur le site dès la première.</p></Card>}
      {sorted.map(([key, group]) => (
        <section key={key || "seules"} className="space-y-4">
          {key ? (
            <div className="flex flex-wrap items-end gap-3" data-outing={group[0].outing}>
              <label className="a-field">Rencontre<input maxLength={80} defaultValue={group[0].outing} onBlur={e => { const v = e.target.value.trim(); if (v && v !== group[0].outing) changeOuting(group, { outing: v }); else e.target.value = group[0].outing ?? ""; }} /></label>
              <label className="a-field">Date<input type="date" defaultValue={group[0].outing_date ?? ""} onBlur={e => { if (e.target.value !== (group[0].outing_date ?? "")) changeOuting(group, { outing_date: e.target.value || null }); }} /></label>
              {picker("Ajouter à cette rencontre", "a-btn-line", group[0])}
            </div>
          ) : sorted.length > 1 && <h2 className="text-lg font-semibold">Photos sans rencontre</h2>}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {group.map((p, i) => (
              <Card key={p.id} className="overflow-hidden">
                <img src={sized(p.image, 700)} alt={p.caption} loading="lazy" style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover" }} />
                <div className="p-4 space-y-3">
                  <label className="a-field">Légende<input maxLength={120} placeholder="Ex. : Sortie kayak de mai" value={p.caption} onFocus={e => { e.target.dataset.old = p.caption; }} onChange={e => edit(p.id, { caption: e.target.value })}
                    onBlur={e => { if (e.target.dataset.old !== p.caption) change(p.id, { caption: p.caption.trim() }); }} /></label>
                  <label className="a-field">Type de groupe<select value={p.category} onChange={e => { edit(p.id, { category: e.target.value }); change(p.id, { category: e.target.value }); }}>
                    {[...new Set([...CATEGORIES, p.category])].map(c => <option key={c}>{c}</option>)}</select></label>
                  <div className="flex gap-2">
                    <button className="a-btn a-btn-line btn-icon" aria-label="Avancer la photo" disabled={i === 0} onClick={() => move(group, i, -1)}><ArrowUp size={16} /></button>
                    <button className="a-btn a-btn-line btn-icon" aria-label="Reculer la photo" disabled={i === group.length - 1} onClick={() => move(group, i, 1)}><ArrowDown size={16} /></button>
                    <button className="a-btn a-btn-line btn-icon ms-auto" aria-label="Retirer la photo" onClick={() => remove(p.id)}><Trash2 size={16} style={{ color: "#C8321F" }} /></button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
