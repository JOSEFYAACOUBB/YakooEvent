/** @jsxImportSource ./i18n */
import { useEffect, useRef, useState } from "react";
import { Box, Check, Layers, PackageCheck, Pencil, Plus, Save, Search, Trash2, Upload, Wrench, X } from "lucide-react";
import { toast } from "./i18n/toast";
import { uploadImage } from "../../lib/images";
import { supabase } from "../../supabaseClient";
import { Card, ConfirmDialog, avatarColor } from "./shared";

type MaterielCondition = "Excellent" | "Bon" | "Usagé" | "En réparation";

type MaterielCategory = "Escalade" | "Kayak" | "Paintball" | "Camping" | "Sécurité" | "Animation" | "Formation" | "Tyrolienne";

interface Assignment { id?: string; person: string; qty: number; since: string; returnDate?: string; }

interface Materiel {
  id: number; name: string; category: MaterielCategory;
  image: string; description: string;
  totalQty: number; availableQty: number;
  assignments: Assignment[];
  rentalPricePerDay: number; purchasePrice?: number;
  condition: MaterielCondition; serialNumber?: string;
  purchaseDate?: string; location?: string;
}

const conditionColors: Record<MaterielCondition, { bg: string; text: string }> = {
  "Excellent": { bg: "rgba(46,139,87,0.1)", text: "#1F6B40" },
  "Bon": { bg: "rgba(59,76,116,0.1)", text: "#3B4C74" },
  "Usagé": { bg: "rgba(245,166,35,0.12)", text: "#8F5400" },
  "En réparation": { bg: "rgba(200,50,31,0.1)", text: "#B3261A" },
};

const catColors: Record<MaterielCategory, string> = {
  "Escalade": "#F5A623", "Kayak": "#3B4C74", "Paintball": "#C8321F",
  "Camping": "#2E8B57", "Sécurité": "#1B2A4A", "Animation": "#6C7BA0",
  "Formation": "#6C7BA0", "Tyrolienne": "#C97A08",
};

export default function MaterielsPage() {
  const [materiels, setMateriels] = useState<Materiel[]>([]);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("Tous");
  const [condFilter, setCondFilter] = useState("Tous");
  const [selected, setSelected] = useState<Materiel | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Materiel | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<any | null>(null);
  const [showAssignModal, setShowAssignModal] = useState<Materiel | null>(null);
  const [assignForm, setAssignForm] = useState({ person: "", qty: 1, returnDate: "" });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const categories: (MaterielCategory | "Tous")[] = ["Tous", "Escalade", "Kayak", "Paintball", "Camping", "Sécurité", "Animation", "Formation", "Tyrolienne"];
  const emptyForm = { name: "", category: "Escalade" as MaterielCategory, image: "", description: "", totalQty: 1, availableQty: 1, assignments: [] as Assignment[], rentalPricePerDay: 0, purchasePrice: 0, condition: "Bon" as MaterielCondition, serialNumber: "", purchaseDate: "", location: "" };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    fetchMateriels();
  }, []);

  const fetchMateriels = async () => {
    try {
      const { data: matsData, error: matsError } = await supabase.from('materiels').select('*');
      if (matsError) throw matsError;

      const { data: assignData, error: assignError } = await supabase.from('materiel_assignments').select('*');
      if (assignError) throw assignError;

      const formatted: Materiel[] = matsData.map((m: any) => {
        const assignments = assignData
          ? assignData
              .filter((a: any) => a.materiel_id === m.id)
              .map((a: any) => ({
                id: a.id,
                person: a.person,
                qty: a.qty,
                since: a.since,
                returnDate: a.return_date || undefined
              }))
          : [];

        return {
          id: m.id,
          name: m.name,
          category: m.category as MaterielCategory,
          image: m.image || "photo-1504280390367-361c6d9f38f4",
          description: m.description || "",
          totalQty: m.total_qty,
          availableQty: m.available_qty,
          assignments,
          rentalPricePerDay: Number(m.rental_price_per_day || 0),
          purchasePrice: m.purchase_price ? Number(m.purchase_price) : undefined,
          condition: m.condition as MaterielCondition,
          serialNumber: m.serial_number || undefined,
          purchaseDate: m.purchase_date || undefined,
          location: m.location || undefined
        };
      });

      setMateriels(formatted);

    } catch (err: any) {
      toast.error("Chargement impossible : " + err.message);
    }
  };

  const filtered = materiels.filter(m => {
    const q = search.toLowerCase();
    const matchSearch = m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q);
    const matchCat = catFilter === "Tous" || m.category === catFilter;
    const matchCond = condFilter === "Tous" || m.condition === condFilter;
    return matchSearch && matchCat && matchCond;
  });

  const totalItems = materiels.reduce((s, m) => s + m.totalQty, 0);
  const availableItems = materiels.reduce((s, m) => s + m.availableQty, 0);
  const inUse = totalItems - availableItems;
  const inRepair = materiels.filter(m => m.condition === "En réparation").length;

  const openAdd = () => { setEditing(null); setForm(emptyForm); setImageFile(null); setImagePreview(null); setShowModal(true); };
  const openEdit = (m: Materiel) => {
    setEditing(m);
    setForm({ ...emptyForm, ...m, purchasePrice: m.purchasePrice ?? 0, serialNumber: m.serialNumber ?? "", purchaseDate: m.purchaseDate ?? "", location: m.location ?? "" });
    setImageFile(null);
    setImagePreview(m.image?.startsWith('http') ? m.image : m.image ? `https://images.unsplash.com/${m.image}?w=500&h=128&fit=crop&auto=format` : null);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error("Le nom du matériel est requis."); return; }

    setUploading(true);
    let finalImageUrl = form.image;

    // Envoi de la photo sur Cloudinary if a file was selected
    if (imageFile) {
      try {
        finalImageUrl = await uploadImage(imageFile, "materiels");
      } catch (err: any) {
        toast.error("Erreur upload photo: " + err.message);
        setUploading(false);
        return;
      }
    }

    const payload = {
      name: form.name,
      category: form.category,
      image: finalImageUrl,
      description: form.description,
      total_qty: form.totalQty,
      available_qty: form.availableQty,
      rental_price_per_day: form.rentalPricePerDay,
      purchase_price: form.purchasePrice || null,
      condition: form.condition,
      serial_number: form.serialNumber || null,
      purchase_date: form.purchaseDate || null,
      location: form.location || null
    };

    try {
      if (editing) {
        const { error } = await supabase.from('materiels').update(payload).eq('id', editing.id);
        if (error) throw error;
        toast.success(`"${form.name}" mis à jour !`);
      } else {
        const { error } = await supabase.from('materiels').insert([payload]);
        if (error) throw error;
        toast.success(`"${form.name}" ajouté à l'inventaire !`);
      }
      setShowModal(false);
      setImageFile(null);
      setImagePreview(null);
      fetchMateriels();
    } catch (err: any) {
      toast.error("Erreur lors de la sauvegarde: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: any) => {
    try {
      const { error } = await supabase.from('materiels').delete().eq('id', id);
      if (error) throw error;
      toast.success("Matériel supprimé de l'inventaire.");
      if (selected?.id === id) setSelected(null);
      setConfirmDelete(null);
      fetchMateriels();
    } catch (err: any) {
      toast.error("Erreur lors de la suppression: " + err.message);
    }
  };

  const handleAssign = async () => {
    if (!assignForm.person.trim()) { toast.error("Nom du bénéficiaire requis."); return; }
    if (!showAssignModal) return;
    if (assignForm.qty > showAssignModal.availableQty) { toast.error(`Seulement ${showAssignModal.availableQty} disponibles.`); return; }
    
    const today = new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
    
    try {
      const assignPayload = {
        materiel_id: showAssignModal.id,
        person: assignForm.person,
        qty: assignForm.qty,
        since: today,
        return_date: assignForm.returnDate || null
      };
      const { error: assignErr } = await supabase.from('materiel_assignments').insert([assignPayload]);
      if (assignErr) throw assignErr;

      const { error: matErr } = await supabase.from('materiels')
        .update({ available_qty: showAssignModal.availableQty - assignForm.qty })
        .eq('id', showAssignModal.id);
      if (matErr) throw matErr;

      setShowAssignModal(null);
      setAssignForm({ person: "", qty: 1, returnDate: "" });
      toast.success(`${assignForm.qty}× "${showAssignModal.name}" attribué à ${assignForm.person} !`);
      fetchMateriels();
    } catch (err: any) {
      toast.error("Erreur lors de l'attribution: " + err.message);
    }
  };

  const handleReturn = async (materielId: any, assignIdx: number) => {
    const mat = materiels.find(m => m.id === materielId);
    if (!mat) return;
    const a = mat.assignments[assignIdx];
    if (!a) return;

    try {
      if (a.id) {
        const { error: delErr } = await supabase.from('materiel_assignments').delete().eq('id', a.id);
        if (delErr) throw delErr;
      }

      const { error: updateErr } = await supabase.from('materiels')
        .update({ available_qty: mat.availableQty + a.qty })
        .eq('id', materielId);
      if (updateErr) throw updateErr;

      toast.success("Retour enregistré !");
      fetchMateriels();
    } catch (err: any) {
      toast.error("Erreur lors du retour: " + err.message);
    }
  };

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total articles", val: totalItems, icon: <Box size={20} />, iconBg: "rgba(27,42,74,0.08)", iconColor: "#1B2A4A" },
          { label: "Disponibles", val: availableItems, icon: <PackageCheck size={20} />, iconBg: "rgba(46,139,87,0.1)", iconColor: "#2E8B57" },
          { label: "En location/usage", val: inUse, icon: <Layers size={20} />, iconBg: "rgba(245,166,35,0.12)", iconColor: "#F5A623" },
          { label: "En réparation", val: inRepair, icon: <Wrench size={20} />, iconBg: "rgba(200,50,31,0.1)", iconColor: "#C8321F" },
        ].map(k => (
          <Card key={k.label} className="p-5 hover:shadow-[0_4px_20px_rgba(0,0,0,0.1)] transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: k.iconBg }}>
                <span style={{ color: k.iconColor }}>{k.icon}</span>
              </div>
            </div>
            <div className="text-2xl font-bold mb-0.5" style={{ color: "#1B2A4A" }}>{k.val}</div>
            <div className="text-xs" style={{ color: "#56637F" }}>{k.label}</div>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2" style={{ color: "#56637F" }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un matériel..."
              className="w-full ps-9 pe-4 py-2 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
          </div>
          <div className="flex gap-1 flex-wrap">
            {categories.map(c => (
              <button key={c} onClick={() => setCatFilter(c)} className="px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors"
                style={{ background: catFilter === c ? "#1B2A4A" : "#EDF0F5", color: catFilter === c ? "white" : "#56637F" }}>{c}</button>
            ))}
          </div>
          <select value={condFilter} onChange={e => setCondFilter(e.target.value)} className="px-3 py-2 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>
            {["Tous", "Excellent", "Bon", "Usagé", "En réparation"].map(c => <option key={c}>{c}</option>)}
          </select>
          <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg text-white flex-shrink-0" style={{ background: "#F5A623", color: "#1B2A4A" }}>
            <Plus size={15} /> Ajouter un matériel
          </button>
        </div>
      </Card>

      {/* Grid + Detail panel */}
      <div className="flex gap-4">
        <div className="flex-1 min-w-0">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(m => {
              const pct = Math.round((m.availableQty / m.totalQty) * 100);
              return (
                <Card key={m.id} className={`overflow-hidden cursor-pointer hover:shadow-[0_4px_20px_rgba(0,0,0,0.12)] transition-all ${selected?.id === m.id ? "ring-2 ring-amber-400" : ""}`}
                  onClick={() => setSelected(m)}>
                  {/* Image */}
                  <div className="relative h-40 bg-gray-100">
                    <img src={m.image?.startsWith('http') ? m.image : `https://images.unsplash.com/${m.image}?w=400&h=160&fit=crop&auto=format`} alt={m.name} className="w-full h-full object-cover" />
                    <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, transparent 40%, rgba(15,28,48,0.75))" }} />
                    <div className="absolute top-2 start-2 px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: catColors[m.category] || "#1B2A4A", color: "white" }}>{m.category}</div>
                    <div className="absolute top-2 end-2 px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: "#fff", color: conditionColors[m.condition].text }}>{m.condition}</div>
                    <div className="absolute bottom-2 start-2 end-2 flex items-end justify-between">
                      <span className="text-white font-bold text-sm leading-tight" style={{ textShadow: "0 1px 4px rgba(0,0,0,0.5)" }}>{m.name}</span>
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full whitespace-nowrap" style={{ background: "rgba(245,166,35,0.9)", color: "#1B2A4A" }}>{m.rentalPricePerDay} TND/j</span>
                    </div>
                  </div>
                  {/* Body */}
                  <div className="p-4">
                    <p className="text-xs leading-relaxed line-clamp-2 mb-3" style={{ color: "#56637F" }}>{m.description}</p>
                    {/* Availability bar */}
                    <div className="mb-3">
                      <div className="flex justify-between text-xs mb-1">
                        <span style={{ color: "#56637F" }}>Disponibilité</span>
                        <span className="font-semibold font-mono" style={{ color: pct > 50 ? "#2E8B57" : pct > 20 ? "#F5A623" : "#C8321F" }}>{m.availableQty}/{m.totalQty}</span>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden" style={{ background: "#EDF0F5" }}>
                        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: pct > 50 ? "#2E8B57" : pct > 20 ? "#F5A623" : "#C8321F" }} />
                      </div>
                    </div>
                    {/* Assignments count */}
                    {m.assignments.length > 0 && (
                      <div className="flex items-center gap-1.5 mb-3">
                        <div className="flex -space-x-1.5">
                          {m.assignments.slice(0, 3).map((a, i) => (
                            <div key={i} className="w-5 h-5 rounded-full border border-white flex items-center justify-center text-xs font-bold text-white" style={{ background: avatarColor(a.person), fontSize: 8 }}>{a.person[0]}</div>
                          ))}
                        </div>
                        <span className="text-xs" style={{ color: "#56637F" }}>{m.assignments.length} attribution{m.assignments.length > 1 ? "s" : ""}</span>
                      </div>
                    )}
                    <div className="flex gap-2 pt-3 border-t" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
                      <button onClick={e => { e.stopPropagation(); setShowAssignModal(m); }} disabled={m.availableQty === 0}
                        className="flex-1 py-1.5 text-xs font-semibold rounded-lg transition-colors disabled:opacity-40"
                        style={{ background: "rgba(245,166,35,0.1)", color: "#8F5400" }}>
                        Attribuer
                      </button>
                      <button onClick={e => { e.stopPropagation(); openEdit(m); }} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-blue-50"><Pencil size={13} style={{ color: "#3B4C74" }} /></button>
                      <button onClick={e => { e.stopPropagation(); setConfirmDelete(m.id); }} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-red-50"><Trash2 size={13} style={{ color: "#C8321F" }} /></button>
                    </div>
                  </div>
                </Card>
              );
            })}
            {filtered.length === 0 && (
              <div className="col-span-3 flex flex-col items-center justify-center py-20">
                <Box size={32} className="mb-3" style={{ color: "#69758F" }} />
                <p className="text-sm" style={{ color: "#56637F" }}>Aucun matériel trouvé.</p>
              </div>
            )}
          </div>
        </div>

        {/* Detail Panel */}
        {selected && (
          <div className="w-80 flex-shrink-0">
            <Card className="overflow-hidden sticky top-20">
              {/* Header image */}
              <div className="relative h-36">
                <img src={selected.image?.startsWith('http') ? selected.image : `https://images.unsplash.com/${selected.image}?w=320&h=144&fit=crop&auto=format`} alt={selected.name} className="w-full h-full object-cover" />
                <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, transparent 20%, rgba(15,28,48,0.85))" }} />
                <button onClick={() => setSelected(null)} className="absolute top-2 end-2 w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(0,0,0,0.4)" }}><X size={14} style={{ color: "white" }} /></button>
                <div className="absolute bottom-3 start-3 end-3">
                  <div className="text-white font-bold text-sm leading-tight">{selected.name}</div>
                  <div className="flex gap-1.5 mt-1">
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: catColors[selected.category] || "#1B2A4A", color: "white" }}>{selected.category}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: conditionColors[selected.condition].bg, color: conditionColors[selected.condition].text }}>{selected.condition}</span>
                  </div>
                </div>
              </div>

              <div className="overflow-y-auto" style={{ maxHeight: "calc(100vh - 280px)" }}>
                {/* Availability */}
                <div className="px-4 py-3 border-b" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      { label: "Total", val: selected.totalQty, color: "#1B2A4A" },
                      { label: "Disponibles", val: selected.availableQty, color: "#2E8B57" },
                      { label: "En usage", val: selected.totalQty - selected.availableQty, color: "#8F5400" },
                    ].map(s => (
                      <div key={s.label} className="rounded-lg py-2" style={{ background: "#F8F9FB" }}>
                        <div className="text-lg font-bold" style={{ color: s.color }}>{s.val}</div>
                        <div className="text-xs" style={{ color: "#69758F" }}>{s.label}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Description */}
                <div className="px-4 py-3 border-b" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
                  <p className="text-xs leading-relaxed" style={{ color: "#56637F" }}>{selected.description}</p>
                </div>

                {/* Info grid */}
                <div className="px-4 py-3 border-b" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { label: "Prix location", val: `${selected.rentalPricePerDay} TND/j`, color: "#8F5400" },
                      ...(selected.purchasePrice ? [{ label: "Prix achat", val: `${selected.purchasePrice} TND`, color: "#1B2A4A" }] : []),
                      ...(selected.location ? [{ label: "Emplacement", val: selected.location, color: "#1B2A4A" }] : []),
                      ...(selected.serialNumber ? [{ label: "N° série", val: selected.serialNumber, color: "#56637F" }] : []),
                      ...(selected.purchaseDate ? [{ label: "Date achat", val: selected.purchaseDate, color: "#56637F" }] : []),
                    ].map(r => (
                      <div key={r.label} className="rounded-lg p-2.5" style={{ background: "#F8F9FB" }}>
                        <div className="text-xs mb-0.5" style={{ color: "#69758F" }}>{r.label}</div>
                        <div className="text-xs font-semibold" style={{ color: r.color }}>{r.val}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Assignments */}
                <div className="px-4 py-3 border-b" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wide" style={{ color: "#56637F" }}>Attributions ({selected.assignments.length})</span>
                    <button onClick={() => setShowAssignModal(selected)} disabled={selected.availableQty === 0}
                      className="flex items-center gap-1 text-xs font-semibold disabled:opacity-40" style={{ color: "#8F5400" }}>
                      <Plus size={11} /> Attribuer
                    </button>
                  </div>
                  {selected.assignments.length === 0 ? (
                    <p className="text-xs py-2 text-center" style={{ color: "#69758F" }}>Aucune attribution active</p>
                  ) : selected.assignments.map((a, i) => (
                    <div key={i} className="flex items-center gap-2 p-2.5 rounded-xl mb-2" style={{ background: "#F8F9FB" }}>
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0" style={{ background: avatarColor(a.person) }}>{a.person[0]}</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold truncate" style={{ color: "#1B2A4A" }}>{a.person}</div>
                        <div className="text-xs" style={{ color: "#69758F" }}>{a.qty}× · depuis {a.since}{a.returnDate ? ` · retour ${a.returnDate}` : ""}</div>
                      </div>
                      <button onClick={() => handleReturn(selected.id, i)} className="text-xs font-semibold px-2 py-0.5 rounded-lg" style={{ background: "rgba(46,139,87,0.1)", color: "#1F6B40" }}>Retour</button>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="px-4 py-3 flex gap-2">
                  <button onClick={() => openEdit(selected)} className="flex-1 py-2 text-xs font-bold rounded-lg text-white" style={{ background: "#1B2A4A" }}>Modifier</button>
                  <button onClick={() => setConfirmDelete(selected.id)} className="flex-1 py-2 text-xs font-bold rounded-lg border" style={{ borderColor: "#C8321F", color: "#C8321F" }}>Supprimer</button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>

      {confirmDelete !== null && (
        <ConfirmDialog
          message={`Supprimer "${materiels.find(m => m.id === confirmDelete)?.name}" de l'inventaire ?`}
          onConfirm={() => handleDelete(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {/* Assign Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowAssignModal(null)} />
          <div className="relative bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="px-6 py-5 border-b flex items-center justify-between" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <div>
                <h2 className="font-bold text-base" style={{ color: "#1B2A4A" }}>Attribuer le matériel</h2>
                <p className="text-xs mt-0.5" style={{ color: "#56637F" }}>{showAssignModal.name} — {showAssignModal.availableQty} disponibles</p>
              </div>
              <button onClick={() => setShowAssignModal(null)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={16} style={{ color: "#56637F" }} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: "#F8F9FB" }}>
                <img src={`https://images.unsplash.com/${showAssignModal.image}?w=56&h=56&fit=crop&auto=format`} alt="" className="w-14 h-14 rounded-lg object-cover flex-shrink-0" />
                <div>
                  <div className="text-sm font-bold" style={{ color: "#1B2A4A" }}>{showAssignModal.name}</div>
                  <div className="text-xs mt-0.5" style={{ color: "#56637F" }}>{showAssignModal.rentalPricePerDay} TND/jour · {showAssignModal.availableQty} dispo</div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Attribué à <span style={{ color: "#C8321F" }}>*</span></label>
                <input value={assignForm.person} onChange={e => setAssignForm(f => ({ ...f, person: e.target.value }))}
                  className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Nom, groupe ou réservation..." style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Quantité</label>
                  <input type="number" min={1} max={showAssignModal.availableQty} value={assignForm.qty} onChange={e => setAssignForm(f => ({ ...f, qty: Math.min(Number(e.target.value), showAssignModal.availableQty) }))}
                    className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Date de retour prévue</label>
                  <input type="date" value={assignForm.returnDate} onChange={e => setAssignForm(f => ({ ...f, returnDate: e.target.value }))}
                    className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
              </div>
              {/* Cost estimate */}
              {assignForm.returnDate && assignForm.qty > 0 && (
                <div className="px-4 py-3 rounded-xl" style={{ background: "rgba(245,166,35,0.08)", border: "1px solid rgba(245,166,35,0.2)" }}>
                  <div className="text-xs font-semibold mb-1" style={{ color: "#8F5400" }}>Estimation du coût</div>
                  <div className="text-sm font-bold font-mono" style={{ color: "#1B2A4A" }}>
                    {(() => {
                      const days = Math.max(1, Math.ceil((new Date(assignForm.returnDate).getTime() - Date.now()) / 86400000));
                      return `${days} jour${days > 1 ? "s" : ""} × ${assignForm.qty} × ${showAssignModal.rentalPricePerDay} TND = ${days * assignForm.qty * showAssignModal.rentalPricePerDay} TND`;
                    })()}
                  </div>
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t flex gap-3 justify-end" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <button onClick={() => setShowAssignModal(null)} className="px-5 py-2.5 text-sm font-medium rounded-lg" style={{ background: "#EDF0F5", color: "#1B2A4A" }}>Annuler</button>
              <button onClick={handleAssign} className="px-5 py-2.5 text-sm font-bold rounded-lg text-white flex items-center gap-2" style={{ background: "#F5A623", color: "#1B2A4A" }}>
                <Check size={14} /> Confirmer l'attribution
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-xl shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="px-6 py-5 border-b flex items-center justify-between sticky top-0 bg-white z-10" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <h2 className="font-bold text-base" style={{ color: "#1B2A4A" }}>{editing ? "Modifier le matériel" : "Nouveau matériel"}</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={16} style={{ color: "#56637F" }} /></button>
            </div>
            <div className="p-6 space-y-4">
              {/* Photo upload */}
              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: "#1B2A4A" }}>Photo du matériel</label>
                {/* Preview */}
                {(imagePreview || form.image) && (
                  <div className="h-32 rounded-xl overflow-hidden mb-2 bg-gray-100 relative group">
                    <img
                      src={imagePreview || (form.image?.startsWith('http') ? form.image : `https://images.unsplash.com/${form.image}?w=500&h=128&fit=crop&auto=format`)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => { setImageFile(null); setImagePreview(null); setForm(f => ({ ...f, image: '' })); }}
                      className="absolute top-2 end-2 w-6 h-6 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ background: 'rgba(200,50,31,0.85)', color: '#fff' }}
                    >
                      <X size={11} />
                    </button>
                  </div>
                )}
                {/* Hidden file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setImageFile(file);
                    setImagePreview(URL.createObjectURL(file));
                  }}
                />
                {/* Drop zone */}
                <div
                  className="rounded-xl border-2 border-dashed p-4 text-center cursor-pointer hover:bg-amber-50 transition-colors"
                  style={{ borderColor: 'rgba(245,166,35,0.4)' }}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (!file || !file.type.startsWith('image/')) return;
                    setImageFile(file);
                    setImagePreview(URL.createObjectURL(file));
                  }}
                >
                  <Upload size={18} className="mx-auto mb-1.5" style={{ color: '#F5A623' }} />
                  <p className="text-xs font-medium" style={{ color: '#56637F' }}>
                    {imageFile ? imageFile.name : <><span style={{ color: '#F5A623' }}>Cliquez</span> ou glissez une photo ici</>}
                  </p>
                  <p className="text-[10px] mt-0.5" style={{ color: '#69758F' }}>JPG, PNG, WEBP — max 5 Mo</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Nom du matériel <span style={{ color: "#C8321F" }}>*</span></label>
                  <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Ex: Harnais EDELRID" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Catégorie</label>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value as MaterielCategory }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>
                    {(["Escalade", "Kayak", "Paintball", "Camping", "Sécurité", "Animation", "Formation", "Tyrolienne"] as MaterielCategory[]).map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>État / Condition</label>
                  <select value={form.condition} onChange={e => setForm(f => ({ ...f, condition: e.target.value as MaterielCondition }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>
                    {(["Excellent", "Bon", "Usagé", "En réparation"] as MaterielCondition[]).map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Quantité totale</label>
                  <input type="number" min={1} value={form.totalQty} onChange={e => { const v = Number(e.target.value); setForm(f => ({ ...f, totalQty: v, availableQty: Math.min(f.availableQty, v) })); }} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none font-mono" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Quantité disponible</label>
                  <input type="number" min={0} max={form.totalQty} value={form.availableQty} onChange={e => setForm(f => ({ ...f, availableQty: Math.min(Number(e.target.value), form.totalQty) }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none font-mono" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Prix de location (TND/jour)</label>
                  <input type="number" min={0} value={form.rentalPricePerDay} onChange={e => setForm(f => ({ ...f, rentalPricePerDay: Number(e.target.value) }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none font-mono" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Prix d&apos;achat (TND)</label>
                  <input type="number" min={0} value={form.purchasePrice || 0} onChange={e => setForm(f => ({ ...f, purchasePrice: Number(e.target.value) }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none font-mono" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>N° de série</label>
                  <input value={form.serialNumber || ""} onChange={e => setForm(f => ({ ...f, serialNumber: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none font-mono" placeholder="Ex: ABC-2024-001" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Date d&apos;achat</label>
                  <input value={form.purchaseDate || ""} onChange={e => setForm(f => ({ ...f, purchaseDate: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Ex: Jan 2024" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Emplacement de stockage</label>
                  <input value={form.location || ""} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Ex: Entrepôt A — Étagère 2" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Description</label>
                  <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none resize-none" placeholder="Caractéristiques, normes, détails techniques..." style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t flex gap-3 justify-end sticky bottom-0 bg-white" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <button onClick={() => setShowModal(false)} className="px-5 py-2.5 text-sm font-medium rounded-lg" style={{ background: "#EDF0F5", color: "#1B2A4A" }}>Annuler</button>
              <button onClick={handleSave} disabled={uploading} className="px-5 py-2.5 text-sm font-bold rounded-lg text-white flex items-center gap-2 disabled:opacity-60" style={{ background: '#F5A623', color: '#1B2A4A' }}>
                {uploading ? <><span className="animate-spin w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full inline-block" /> Envoi...</> : <><Save size={14} /> {editing ? 'Enregistrer' : "Ajouter à l'inventaire"}</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
