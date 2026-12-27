/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { AlertCircle, Clock, Pencil, Plus, Trash2, UserRound, Users, X } from "lucide-react";
import { toast } from "./i18n/toast";
import { uploadImage } from "../../lib/images";
import { supabase } from "../../supabaseClient";
import { Card, ConfirmDialog } from "./shared";

interface Activity {
  id: string; title: string; category: string; description: string;
  image_url: string; duration?: string; min_age?: string;
  max_people?: number; highlights?: string[]; active?: boolean;
}

export default function ActivitiesPage() {
  const [tab, setTab] = useState("Tous");
  const [search, setSearch] = useState("");
  const [activities, setActivities] = useState<Activity[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", category: "Aventure", description: "", image_url: "", duration: "", min_age: "", max_people: 0, highlights: "" });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchActivities = async () => {
      const { data, error } = await supabase.from('activities').select('*');
      if (!error && data) {
        setActivities(data);
      }
      setLoading(false);
    };
    fetchActivities();
  }, []);

  const tabs = ["Tous", "Aventure", "Team Building", "Hébergement & Camping", "Formation", "Anniversaires", "Scientifiques", "Centre de formation"];
  const q = search.trim().toLowerCase();
  const filtered = activities.filter(a => (tab === "Tous" || a.category === tab) && (!q || a.title.toLowerCase().includes(q)));

  const openAdd = () => {
    setEditing(null);
    setForm({ title: "", category: "Aventure", description: "", image_url: "", duration: "", min_age: "", max_people: 0, highlights: "" });
    setImageFile(null);
    setShowModal(true);
  };

  const openEdit = (act: Activity) => {
    setEditing(act);
    setForm({
      title: act.title,
      category: act.category,
      description: act.description || "",
      image_url: act.image_url || "",
      duration: act.duration || "",
      min_age: act.min_age || "",
      max_people: act.max_people || 0,
      highlights: (act.highlights || []).join(", "),
    });
    setImageFile(null);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) { toast.error("Le nom de l'activité est requis."); return; }
    if (!form.image_url.trim() && !imageFile) { toast.error("L'image est requise."); return; }

    setIsUploading(true);
    let finalImageUrl = form.image_url;

    if (imageFile) {
      try {
        finalImageUrl = await uploadImage(imageFile, "activities");
      } catch (compressErr: any) {
        toast.error("Erreur lors de l'envoi de l'image : " + compressErr.message);
        setIsUploading(false);
        return;
      }
    }

    const payload = {
      title: form.title,
      category: form.category,
      description: form.description,
      image_url: finalImageUrl,
      duration: form.duration || null,
      min_age: form.min_age || null,
      max_people: form.max_people || null,
      highlights: form.highlights ? form.highlights.split(",").map(h => h.trim()).filter(Boolean) : [],
    };

    if (editing) {
      const { error } = await supabase.from('activities').update(payload).eq('id', editing.id);
      if (!error) {
        setActivities(prev => prev.map(a => a.id === editing.id ? { ...a, ...payload } as Activity : a));
        toast.success(`Activité "${form.title}" mise à jour !`);
        setShowModal(false);
      } else {
        toast.error("Erreur lors de la mise à jour: " + error.message);
      }
    } else {
      const { data, error } = await supabase.from('activities').insert(payload).select().single();
      if (!error && data) {
        setActivities(prev => [...prev, data]);
        toast.success(`Activité "${form.title}" ajoutée !`);
        setShowModal(false);
      } else {
        toast.error("Erreur lors de l'ajout: " + (error?.message || ""));
      }
    }
    setIsUploading(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('activities').delete().eq('id', id);
    if (!error) {
      setActivities(prev => prev.filter(a => a.id !== id));
      setConfirmDelete(null);
      toast.success("Activité supprimée.");
    } else {
      toast.error("Suppression impossible : " + error.message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-1 flex-wrap">
          {tabs.map(t => (
            <button key={t} onClick={() => setTab(t)} className="px-3 py-1.5 text-xs font-medium rounded-lg transition-colors"
              style={{ background: tab === t ? "#1B2A4A" : "white", color: tab === t ? "white" : "#56637F", boxShadow: tab === t ? "none" : "0 0 0 1px rgba(27,42,74,0.16)" }}>{t}</button>
          ))}
        </div>
        <input type="search" aria-label="Rechercher une activité" placeholder="Rechercher" value={search} onChange={e => setSearch(e.target.value)} className="px-3 ms-auto w-52 max-sm:w-full" />
        <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}>
          <Plus size={15} /> Ajouter une activité
        </button>
      </div>

      {loading ? (
        <div className="text-center py-20 text-gray-500">Chargement...</div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <AlertCircle size={32} className="mb-3" style={{ color: "#69758F" }} />
          <p className="text-sm" style={{ color: "#56637F" }}>Aucune activité trouvée.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(act => (
            <Card key={act.id} className="overflow-hidden">
              <div className="relative h-44 bg-gray-100">
                <img src={act.image_url || "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=400&h=176&fit=crop"} alt={act.title} className="w-full h-full object-cover" />
                <div className="absolute top-3 start-3 px-2 py-1 rounded-full text-xs font-semibold" style={{ background: "#1B2A4A", color: "white" }}>{act.category}</div>
              </div>
              <div className="p-4">
                <h4 className="font-semibold text-sm mb-1" style={{ color: "#1B2A4A" }}>{act.title}</h4>
                <p className="text-xs leading-relaxed line-clamp-2 mb-2" style={{ color: "#56637F" }}>{act.description}</p>
                <div className="flex items-center gap-3 text-[10px] mb-3" style={{ color: "#69758F" }}>
                  {act.duration && <span className="flex items-center gap-1"><Clock size={13} />{act.duration}</span>}
                  {act.min_age && <span className="flex items-center gap-1"><UserRound size={13} />{act.min_age}</span>}
                  {act.max_people && <span className="flex items-center gap-1"><Users size={13} />Max {act.max_people}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => openEdit(act)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors hover:bg-gray-50"><Pencil size={12} /> Modifier</button>
                  <button aria-label={`Supprimer ${act.title}`} onClick={() => setConfirmDelete(act.id)} className="ms-auto w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50 transition-colors"><Trash2 size={13} style={{ color: "#C8321F" }} /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {confirmDelete !== null && (
        <ConfirmDialog
          message="Supprimer cette activité ? Cette action est irréversible."
          onConfirm={() => handleDelete(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {showModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => !isUploading && setShowModal(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-xl shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-5 border-b flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="font-semibold text-base">{editing ? "Modifier l'activité" : "Nouvelle activité"}</h2>
              <button onClick={() => !isUploading && setShowModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100" disabled={isUploading}><X size={16} /></button>
            </div>
            <div className="p-6 space-y-4">
              {/* Title */}
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Nom de l'activité <span style={{ color: "#C8321F" }}>*</span></label>
                <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} disabled={isUploading} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none focus:ring-2 focus:ring-amber-400" style={{ background: "#EDF0F5" }} placeholder="Ex: Accrobranche Aventure" />
              </div>
              {/* Category */}
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Catégorie</label>
                <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} disabled={isUploading} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5" }}>
                  {["Aventure", "Team Building", "Hébergement & Camping", "Formation", "Anniversaires", "Scientifiques", "Centre de formation"].map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              {/* Description */}
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Description</label>
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} disabled={isUploading} rows={3} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none resize-none" style={{ background: "#EDF0F5" }} placeholder="Décrivez l'activité en quelques lignes..." />
              </div>
              {/* Image Upload */}
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Image de l'activité <span style={{ color: "#C8321F" }}>*</span></label>
                <input type="file" accept="image/*" onChange={e => setImageFile(e.target.files?.[0] || null)} disabled={isUploading} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5" }} />

                {(imageFile || form.image_url) && (
                  <div className="mt-2 rounded-lg overflow-hidden h-32 bg-gray-100">
                    <img src={imageFile ? URL.createObjectURL(imageFile) : form.image_url} alt="Aperçu" className="w-full h-full object-cover" onError={e => (e.currentTarget.style.display = "none")} />
                  </div>
                )}
              </div>
              {/* Duration + Min Age + Max People (row) */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Durée</label>
                  <input value={form.duration} onChange={e => setForm(f => ({ ...f, duration: e.target.value }))} disabled={isUploading} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5" }} placeholder="2–3 heures" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Âge min</label>
                  <input value={form.min_age} onChange={e => setForm(f => ({ ...f, min_age: e.target.value }))} disabled={isUploading} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5" }} placeholder="6 ans" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Max personnes</label>
                  <input type="number" value={form.max_people || ""} onChange={e => setForm(f => ({ ...f, max_people: parseInt(e.target.value) || 0 }))} disabled={isUploading} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5" }} placeholder="10" />
                </div>
              </div>
              {/* Highlights */}
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Points forts <span className="font-normal" style={{ color: "#56637F" }}>(séparés par des virgules)</span></label>
                <input value={form.highlights} onChange={e => setForm(f => ({ ...f, highlights: e.target.value }))} disabled={isUploading} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5" }} placeholder="Équipements fournis, Encadrement certifié, Assurance incluse" />
              </div>
            </div>
            <div className="px-6 py-4 border-t flex gap-3 justify-end sticky bottom-0 bg-white" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <button onClick={() => setShowModal(false)} disabled={isUploading} className="px-5 py-2 text-sm font-medium rounded-lg disabled:opacity-50" style={{ background: "#EDF0F5", color: "#1B2A4A" }}>Annuler</button>
              <button onClick={handleSave} disabled={isUploading} className="px-5 py-2 text-sm font-medium rounded-lg text-white flex items-center gap-2 disabled:opacity-50" style={{ background: "#F5A623", color: "#1B2A4A" }}>
                {isUploading ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
