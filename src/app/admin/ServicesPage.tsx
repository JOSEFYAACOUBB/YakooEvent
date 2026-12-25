import { useEffect, useState } from "react";
import { Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../supabaseClient";
import { Card, ConfirmDialog, useLang } from "./shared";

interface Service { id: number; name: string; icon: string; category: string; description: string; priceFrom: number; priceTo?: number; duration: string; minGroup: number; maxGroup?: number; active: boolean; tags: string[]; }

export default function ServicesPage() {
  const { lang } = useLang();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [catFilter, setCatFilter] = useState("Tous");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const emptyForm: Omit<Service, "id"> = { name: "", icon: "🎯", category: "Aventure", description: "", priceFrom: 0, priceTo: undefined, duration: "", minGroup: 1, maxGroup: undefined, active: true, tags: [] };
  const [form, setForm] = useState(emptyForm);
  const [tagInput, setTagInput] = useState("");

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      const { data, error } = await supabase.from('services').select('*').order('id', { ascending: true });
      if (error) throw error;
      if (data && data.length > 0) {
        setServices(data.map((s: any) => ({
          id: s.id,
          name: s.name,
          icon: s.icon || "🎯",
          category: s.category || "Aventure",
          description: s.description || "",
          priceFrom: Number(s.price_from || 0),
          priceTo: s.price_to ? Number(s.price_to) : undefined,
          duration: s.duration || "",
          minGroup: s.min_group || 1,
          maxGroup: s.max_group ? Number(s.max_group) : undefined,
          active: s.active,
          tags: Array.isArray(s.tags) ? s.tags : []
        })));
      } else {
        setServices([]);
      }
    } catch (e: any) {
      toast.error("Chargement impossible : " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error("Nom requis."); return; }
    try {
      const payload = {
        name: form.name,
        icon: form.icon,
        category: form.category,
        description: form.description,
        price_from: form.priceFrom,
        price_to: form.priceTo || null,
        duration: form.duration,
        min_group: form.minGroup,
        max_group: form.maxGroup || null,
        active: form.active,
        tags: form.tags || []
      };
      if (editing) {
        const { error } = await supabase.from('services').update(payload).eq('id', editing.id);
        if (error) throw error;
        toast.success(`Service "${form.name}" mis à jour !`);
      } else {
        const { error } = await supabase.from('services').insert([payload]);
        if (error) throw error;
        toast.success(`Service "${form.name}" ajouté !`);
      }
      setShowModal(false);
      fetchServices();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const toggleActive = async (s: Service) => {
    try {
      const { error } = await supabase.from('services').update({ active: !s.active }).eq('id', s.id);
      if (error) throw error;
      fetchServices();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const { error } = await supabase.from('services').delete().eq('id', id);
      if (error) throw error;
      setConfirmDelete(null);
      toast.success("Service supprimé.");
      fetchServices();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const addTag = () => { if (tagInput.trim() && !form.tags.includes(tagInput.trim())) { setForm(f => ({ ...f, tags: [...f.tags, tagInput.trim()] })); setTagInput(""); } };
  const cats = ["Tous", ...Array.from(new Set(services.map(s => s.category)))];
  const filtered = catFilter === "Tous" ? services : services.filter(s => s.category === catFilter);
  const openAdd = () => { setEditing(null); setForm(emptyForm); setTagInput(""); setShowModal(true); };
  const openEdit = (s: Service) => { setEditing(s); setForm({ ...s }); setTagInput(""); setShowModal(true); };

  return (
    <div className="space-y-4" style={{ direction: lang === "ar" ? "rtl" : "ltr" }}>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-1 flex-wrap">{cats.map(c => <button key={c} onClick={() => setCatFilter(c)} className="px-3 py-1.5 text-xs font-medium rounded-lg transition-colors" style={{ background: catFilter === c ? "#1B2A4A" : "white", color: catFilter === c ? "white" : "#56637F", boxShadow: catFilter === c ? "none" : "0 0 0 1px rgba(27,42,74,0.16)" }}>{c}</button>)}</div>
        <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}><Plus size={15} /> Ajouter un service</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map(s => (
          <Card key={s.id} className={`overflow-hidden hover:shadow-[0_4px_20px_rgba(0,0,0,0.1)] transition-shadow ${!s.active ? "opacity-60" : ""}`}>
            <div className="px-5 py-4" style={{ background: "linear-gradient(135deg, rgba(27,42,74,0.04), rgba(245,166,35,0.04))", borderBottom: "1px solid rgba(27,42,74,0.06)" }}>
              <div className="flex items-start justify-between mb-2">
                <div className="text-3xl">{s.icon}</div>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: "rgba(27,42,74,0.06)", color: "#56637F" }}>{s.category}</span>
              </div>
              <h4 className="font-bold text-sm" style={{ color: "#1B2A4A" }}>{s.name}</h4>
            </div>
            <div className="p-4">
              <p className="text-xs leading-relaxed line-clamp-3 mb-3" style={{ color: "#56637F" }}>{s.description}</p>
              <div className="grid grid-cols-2 gap-2 mb-3">
                <div className="rounded-lg p-2 text-center" style={{ background: "#F8F9FB" }}>
                  <div className="text-xs font-bold" style={{ color: "#8F5400" }}>{s.priceFrom}{s.priceTo ? `–${s.priceTo}` : "+"} TND</div>
                  <div className="text-xs mt-0.5" style={{ color: "#69758F" }}>/ pers.</div>
                </div>
                <div className="rounded-lg p-2 text-center" style={{ background: "#F8F9FB" }}>
                  <div className="text-xs font-bold" style={{ color: "#1B2A4A" }}>{s.duration}</div>
                  <div className="text-xs mt-0.5" style={{ color: "#69758F" }}>Durée</div>
                </div>
              </div>
              <div className="text-xs mb-3" style={{ color: "#56637F" }}>
                Groupe : {s.minGroup}{s.maxGroup ? `–${s.maxGroup}` : "+"} pers.
              </div>
              <div className="flex flex-wrap gap-1 mb-3">
                {s.tags.map(tag => <span key={tag} className="px-1.5 py-0.5 rounded text-xs" style={{ background: "#EDF0F5", color: "#56637F" }}>{tag}</span>)}
              </div>
              <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
                <button onClick={() => toggleActive(s)} className="w-9 h-5 rounded-full relative transition-colors" style={{ background: s.active ? "#2E8B57" : "#E8EBF0" }}>
                  <div className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-all" style={{ left: s.active ? "calc(100% - 18px)" : 2 }} />
                </button>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(s)} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-blue-50"><Pencil size={12} style={{ color: "#3B4C74" }} /></button>
                  <button onClick={() => setConfirmDelete(s.id)} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50"><Trash2 size={12} style={{ color: "#C8321F" }} /></button>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
      {confirmDelete !== null && <ConfirmDialog message={`Supprimer "${services.find(s => s.id === confirmDelete)?.name}" ?`} onConfirm={() => handleDelete(confirmDelete!)} onCancel={() => setConfirmDelete(null)} />}
      {showModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-5 border-b flex items-center justify-between sticky top-0 bg-white z-10" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <h2 className="font-bold text-base" style={{ color: "#1B2A4A" }}>{editing ? "Modifier le service" : "Nouveau service"}</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={16} style={{ color: "#56637F" }} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-4 gap-3">
                <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Icône</label><input value={form.icon} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))} className="w-full px-2 py-2.5 text-2xl text-center rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none" }} /></div>
                <div className="col-span-3"><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Nom *</label><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Catégorie</label><input value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
                <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Durée</label><input value={form.duration} onChange={e => setForm(f => ({ ...f, duration: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Ex: 2h–4h" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
                <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Prix de (TND)</label><input type="number" value={form.priceFrom} onChange={e => setForm(f => ({ ...f, priceFrom: Number(e.target.value) }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none font-mono" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
                <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Prix à (TND)</label><input type="number" value={form.priceTo || ""} onChange={e => setForm(f => ({ ...f, priceTo: e.target.value ? Number(e.target.value) : undefined }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none font-mono" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
                <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Groupe min.</label><input type="number" value={form.minGroup} onChange={e => setForm(f => ({ ...f, minGroup: Number(e.target.value) }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
                <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Groupe max.</label><input type="number" value={form.maxGroup || ""} onChange={e => setForm(f => ({ ...f, maxGroup: e.target.value ? Number(e.target.value) : undefined }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
              </div>
              <div><label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Description</label><textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none resize-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} /></div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Tags</label>
                <div className="flex gap-2 mb-2">
                  <input value={tagInput} onChange={e => setTagInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addTag()} className="flex-1 px-3 py-2 text-sm rounded-lg outline-none" placeholder="Ajouter un tag..." style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                  <button onClick={addTag} className="px-3 py-2 text-xs font-bold rounded-lg text-white" style={{ background: "#1B2A4A" }}>+</button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {form.tags.map(t => <span key={t} className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs" style={{ background: "#EDF0F5", color: "#1B2A4A" }}>{t}<button onClick={() => setForm(f => ({ ...f, tags: f.tags.filter(x => x !== t) }))}><X size={9} /></button></span>)}
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t flex gap-3 justify-end sticky bottom-0 bg-white" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <button onClick={() => setShowModal(false)} className="px-5 py-2.5 text-sm font-medium rounded-lg" style={{ background: "#EDF0F5", color: "#1B2A4A" }}>Annuler</button>
              <button onClick={handleSave} className="px-5 py-2.5 text-sm font-bold rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}><Save size={14} className="inline mr-1.5" />{editing ? "Enregistrer" : "Ajouter"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
