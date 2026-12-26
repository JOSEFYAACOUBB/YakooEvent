import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { uploadImage } from "../../lib/images";
import { sized } from "../../lib/photo";
import { supabase } from "../../supabaseClient";
import { Card, confirmAction, must } from "./shared";

type Photo = { id: number; image: string; caption: string; category: string; display_order: number };
// « Team building » et « Écoles » alimentent aussi les pages Entreprises et Écoles
const CATEGORIES = ["Team building", "Écoles", "Familles et amis", "Camping"];

export default function GalleryPage() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [progress, setProgress] = useState("");

  const load = async () => {
    const { data, error } = await supabase.from("gallery").select("*").order("display_order").order("id", { ascending: false });
    setFailed(error ? error.message : "");
    setPhotos((data ?? []) as Photo[]);
    setReady(true);
  };
  useEffect(() => { load(); }, []);

  const add = async (files: File[]) => {
    let first = Math.min(0, ...photos.map(p => p.display_order));
    const errors: string[] = [];
    for (const [i, file] of files.entries()) {
      setProgress(`Envoi ${i + 1} / ${files.length}...`);
      try {
        const image = await uploadImage(file, "gallery");
        await must(supabase.from("gallery").insert([{ image, category, caption: "", display_order: --first }]));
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
  const move = async (i: number, by: number) => {
    const next = [...photos];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    const changed = next.map((p, k) => ({ ...p, display_order: k + 1 }));
    const before = new Map(photos.map(p => [p.id, p.display_order]));
    setPhotos(changed);
    try { for (const p of changed) if (before.get(p.id) !== p.display_order) await must(supabase.from("gallery").update({ display_order: p.display_order }).eq("id", p.id)); }
    catch (e: any) { toast.error("Ordre non enregistré : " + e.message); load(); }
  };
  const remove = async (id: number) => {
    if (!await confirmAction("Retirer cette photo du site ?", "Retirer")) return;
    try { await must(supabase.from("gallery").delete().eq("id", id)); setPhotos(prev => prev.filter(p => p.id !== id)); toast.success("Photo retirée du site"); }
    catch (e: any) { toast.error("Suppression impossible : " + e.message); }
  };

  if (!ready) return <Card className="p-5"><p>Chargement...</p></Card>;
  if (failed) return <Card className="p-5"><p><strong>La galerie n'est pas encore disponible.</strong> Exécutez site_features.sql dans Supabase, puis rechargez cette page. ({failed})</p></Card>;
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="flex flex-wrap items-end gap-3">
          <label className="a-field">Type de groupe<select value={category} onChange={e => setCategory(e.target.value)}>{CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
          <label className="a-btn a-btn-amber" style={{ cursor: "pointer" }} aria-disabled={!!progress}>
            <ImagePlus size={18} />{progress || "Ajouter des photos"}
            <input type="file" accept="image/*" multiple disabled={!!progress} className="sr-only" onChange={e => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) add(files); }} />
          </label>
        </div>
        <p className="muted mt-3">Publiez seulement les photos de personnes qui ont donné leur accord. Pour les enfants, il faut celui des parents.</p>
      </Card>
      {photos.length === 0 && <Card className="p-8 text-center"><p>Aucune photo. La section apparaîtra sur le site dès la première.</p></Card>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {photos.map((p, i) => (
          <Card key={p.id} className="overflow-hidden">
            <img src={sized(p.image, 700)} alt={p.caption} loading="lazy" style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover" }} />
            <div className="p-4 space-y-3">
              <label className="a-field">Légende<input maxLength={120} placeholder="Ex. : Sortie kayak de mai" value={p.caption} onFocus={e => { e.target.dataset.old = p.caption; }} onChange={e => edit(p.id, { caption: e.target.value })}
                onBlur={e => { if (e.target.dataset.old !== p.caption) change(p.id, { caption: p.caption.trim() }); }} /></label>
              <label className="a-field">Type de groupe<select value={p.category} onChange={e => { edit(p.id, { category: e.target.value }); change(p.id, { category: e.target.value }); }}>
                {[...new Set([...CATEGORIES, p.category])].map(c => <option key={c}>{c}</option>)}</select></label>
              <div className="flex gap-2">
                <button className="a-btn a-btn-line btn-icon" aria-label="Avancer la photo" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
                <button className="a-btn a-btn-line btn-icon" aria-label="Reculer la photo" disabled={i === photos.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
                <button className="a-btn a-btn-line btn-icon ms-auto" aria-label="Retirer la photo" onClick={() => remove(p.id)}><Trash2 size={16} style={{ color: "#C8321F" }} /></button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
