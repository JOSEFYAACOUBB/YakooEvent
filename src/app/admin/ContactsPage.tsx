/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { AtSign, CheckCheck, ClipboardList, Copy, Globe, Layers, MapPin, Pencil, Phone, Save, Search, Smartphone, Trash2, UserPlus, Users, X } from "lucide-react";
import { toast } from "./i18n/toast";
import { supabase } from "../../supabaseClient";
import { Card, ConfirmDialog, avatarColor, initials } from "./shared";

type ContactType = "Client" | "Fournisseur" | "Partenaire" | "Staff" | "Moniteur";

interface Contact {
  id: number; name: string; email: string; phone: string;
  type: ContactType; company?: string; role?: string;
  address?: string; notes?: string; lastContact?: string;
  tags?: string[]; whatsapp?: string; website?: string;
}

const contactTypeColors: Record<ContactType, { bg: string; text: string }> = {
  "Client": { bg: "rgba(59,76,116,0.1)", text: "#3B4C74" },
  "Fournisseur": { bg: "rgba(108,123,160,0.1)", text: "#56637F" },
  "Partenaire": { bg: "rgba(245,166,35,0.12)", text: "#8F5400" },
  "Staff": { bg: "rgba(46,139,87,0.1)", text: "#1F6B40" },
  "Moniteur": { bg: "rgba(108,123,160,0.1)", text: "#56637F" },
};

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("Tous");
  const [selected, setSelected] = useState<Contact | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [view, setView] = useState<"grid" | "table">("grid");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const emptyForm: Omit<Contact, "id"> = { name: "", email: "", phone: "", type: "Client", company: "", role: "", address: "", notes: "", lastContact: "", tags: [], whatsapp: "", website: "" };
  const [form, setForm] = useState<Omit<Contact, "id">>(emptyForm);

  const types: (ContactType | "Tous")[] = ["Tous", "Client", "Fournisseur", "Partenaire", "Staff", "Moniteur"];

  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      const { data, error } = await supabase.from('admin_contacts').select('*').order('id', { ascending: true });
      if (error) throw error;
      if (data && data.length > 0) {
        setContacts(data.map((c: any) => ({
          id: c.id,
          name: c.name,
          email: c.email || "",
          phone: c.phone || "",
          type: c.type as ContactType,
          company: c.company || "",
          role: c.role || "",
          address: c.address || "",
          notes: c.notes || "",
          lastContact: c.last_contact || "",
          tags: Array.isArray(c.tags) ? c.tags : [],
          whatsapp: c.whatsapp || "",
          website: c.website || ""
        })));
      } else {
        setContacts([]);
      }
    } catch (e: any) {
      toast.error("Chargement impossible : " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const filtered = contacts.filter(c => {
    const q = search.toLowerCase();
    const matchSearch = c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || (c.company || "").toLowerCase().includes(q);
    const matchType = typeFilter === "Tous" || c.type === typeFilter;
    return matchSearch && matchType;
  });

  const openAdd = () => { setEditing(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (c: Contact) => { setEditing(c); setForm({ ...c }); setShowModal(true); };

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) { toast.error("Nom et téléphone requis."); return; }
    try {
      const payload = {
        name: form.name,
        email: form.email,
        phone: form.phone,
        type: form.type,
        company: form.company,
        role: form.role,
        address: form.address,
        notes: form.notes,
        tags: form.tags || [],
        whatsapp: form.whatsapp,
        website: form.website,
        last_contact: new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" })
      };
      if (editing) {
        const { error } = await supabase.from('admin_contacts').update(payload).eq('id', editing.id);
        if (error) throw error;
        toast.success(`Contact "${form.name}" mis à jour !`);
      } else {
        const { error } = await supabase.from('admin_contacts').insert([payload]);
        if (error) throw error;
        toast.success(`Contact "${form.name}" ajouté !`);
      }
      setShowModal(false);
      fetchContacts();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const { error } = await supabase.from('admin_contacts').delete().eq('id', id);
      if (error) throw error;
      if (selected?.id === id) setSelected(null);
      setConfirmDelete(null);
      toast.success("Contact supprimé.");
      fetchContacts();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text).then(() => { setCopiedId(key); setTimeout(() => setCopiedId(null), 1500); });
  };

  const counts = types.slice(1).reduce((acc, t) => ({ ...acc, [t]: contacts.filter(c => c.type === t).length }), {} as Record<string, number>);

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { label: "Total", val: contacts.length, color: "#1B2A4A", bg: "rgba(27,42,74,0.08)" },
          { label: "Clients", val: counts["Client"] || 0, color: "#3B4C74", bg: "rgba(59,76,116,0.1)" },
          { label: "Fournisseurs", val: counts["Fournisseur"] || 0, color: "#56637F", bg: "rgba(108,123,160,0.1)" },
          { label: "Partenaires", val: counts["Partenaire"] || 0, color: "#8F5400", bg: "rgba(245,166,35,0.12)" },
          { label: "Staff & Moniteurs", val: (counts["Staff"] || 0) + (counts["Moniteur"] || 0), color: "#1F6B40", bg: "rgba(46,139,87,0.1)" },
        ].map(k => (
          <Card key={k.label} className="px-4 py-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-base flex-shrink-0" style={{ background: k.bg, color: k.color }}>{k.val}</div>
            <span className="text-xs font-medium" style={{ color: "#56637F" }}>{k.label}</span>
          </Card>
        ))}
      </div>

      {/* Toolbar */}
      <Card className="p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-48">
            <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2" style={{ color: "#56637F" }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un contact..."
              className="w-full ps-9 pe-4 py-2 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
          </div>
          <div className="flex gap-1">
            {types.map(t => (
              <button key={t} onClick={() => setTypeFilter(t)} className="px-3 py-1.5 text-xs font-medium rounded-lg transition-colors"
                style={{ background: typeFilter === t ? "#1B2A4A" : "#EDF0F5", color: typeFilter === t ? "white" : "#56637F" }}>{t}</button>
            ))}
          </div>
          <div className="flex gap-1 ms-auto">
            {(["grid", "table"] as const).map(v => (
              <button key={v} onClick={() => setView(v)} className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
                style={{ background: view === v ? "#1B2A4A" : "#EDF0F5" }}>
                {v === "grid" ? <Layers size={14} style={{ color: view === v ? "white" : "#56637F" }} /> : <ClipboardList size={14} style={{ color: view === v ? "white" : "#56637F" }} />}
              </button>
            ))}
          </div>
          <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}>
            <UserPlus size={15} /> Ajouter
          </button>
        </div>
      </Card>

      {/* Content */}
      <div className="flex gap-4">
        {/* Grid / Table */}
        <div className="flex-1 min-w-0">
          {view === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map(c => (
                <Card key={c.id} className={`p-4 cursor-pointer transition-all hover:shadow-[0_4px_20px_rgba(0,0,0,0.12)] ${selected?.id === c.id ? "ring-2 ring-amber-400" : ""}`}
                  onClick={() => setSelected(c)}>
                  <div className="flex items-start gap-3 mb-3">
                    <div className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-sm text-white flex-shrink-0" style={{ background: avatarColor(c.name) }}>{initials(c.name)}</div>
                    <div className="flex-1 min-w-0">
                      <div translate="no" className="font-semibold text-sm truncate" style={{ color: "#1B2A4A" }}>{c.name}</div>
                      {c.role && <div translate="no" className="text-xs truncate" style={{ color: "#56637F" }}>{c.role}</div>}
                      {c.company && <div className="text-xs font-medium truncate" style={{ color: "#8F5400" }}>{c.company}</div>}
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold flex-shrink-0" style={{ background: contactTypeColors[c.type].bg, color: contactTypeColors[c.type].text }}>{c.type}</span>
                  </div>
                  <div className="space-y-1.5 mb-3">
                    <div className="flex items-center gap-2 text-xs" style={{ color: "#56637F" }}>
                      <Phone size={11} /><span className="truncate">{c.phone}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs" style={{ color: "#56637F" }}>
                      <AtSign size={11} /><span className="truncate">{c.email}</span>
                    </div>
                    {c.address && <div className="flex items-center gap-2 text-xs" style={{ color: "#56637F" }}><MapPin size={11} /><span className="truncate">{c.address}</span></div>}
                  </div>
                  {c.tags && c.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {c.tags.map(tag => <span key={tag} className="px-1.5 py-0.5 rounded text-xs" style={{ background: "#EDF0F5", color: "#56637F" }}>{tag}</span>)}
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: "rgba(27,42,74,0.07)" }}>
                    <span className="text-xs" style={{ color: "#69758F" }}>Dernier contact : {c.lastContact || "—"}</span>
                    <div className="flex gap-1">
                      <button onClick={e => { e.stopPropagation(); openEdit(c); }} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-blue-50"><Pencil size={12} style={{ color: "#3B4C74" }} /></button>
                      <button onClick={e => { e.stopPropagation(); setConfirmDelete(c.id); }} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50"><Trash2 size={12} style={{ color: "#C8321F" }} /></button>
                    </div>
                  </div>
                </Card>
              ))}
              {filtered.length === 0 && (
                <div className="col-span-3 flex flex-col items-center justify-center py-20">
                  <Users size={32} className="mb-3" style={{ color: "#69758F" }} />
                  <p className="text-sm" style={{ color: "#56637F" }}>Aucun contact trouvé.</p>
                </div>
              )}
            </div>
          ) : (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ background: "#F8F9FB" }}>
                      {["Contact", "Type", "Téléphone", "Email", "Entreprise", "Dernier contact", "Actions"].map(h => (
                        <th key={h} className="px-4 py-3 text-start text-xs font-semibold whitespace-nowrap" style={{ color: "#56637F" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(c => (
                      <tr key={c.id} className="border-t hover:bg-gray-50 transition-colors cursor-pointer" style={{ borderColor: "rgba(27,42,74,0.06)" }} onClick={() => setSelected(c)}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0" style={{ background: avatarColor(c.name) }}>{initials(c.name)}</div>
                            <div><div translate="no" className="text-xs font-semibold" style={{ color: "#1B2A4A" }}>{c.name}</div>{c.role && <div translate="no" className="text-xs" style={{ color: "#56637F" }}>{c.role}</div>}</div>
                          </div>
                        </td>
                        <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: contactTypeColors[c.type].bg, color: contactTypeColors[c.type].text }}>{c.type}</span></td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: "#56637F" }}>{c.phone}</td>
                        <td className="px-4 py-3 text-xs" style={{ color: "#56637F" }}>{c.email}</td>
                        <td className="px-4 py-3 text-xs" style={{ color: "#56637F" }}>{c.company || "—"}</td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: "#69758F" }}>{c.lastContact || "—"}</td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1">
                            <button onClick={e => { e.stopPropagation(); openEdit(c); }} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-blue-50"><Pencil size={12} style={{ color: "#3B4C74" }} /></button>
                            <button onClick={e => { e.stopPropagation(); setConfirmDelete(c.id); }} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50"><Trash2 size={12} style={{ color: "#C8321F" }} /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>

        {/* Detail Panel */}
        {selected && (
          <div className="w-80 flex-shrink-0">
            <Card className="overflow-hidden sticky top-20">
              {/* Header */}
              <div className="px-5 py-4 flex items-center justify-between border-b" style={{ borderColor: "rgba(27,42,74,0.08)", background: "linear-gradient(135deg, #1B2A4A, #1B2A4A)" }}>
                <span className="text-sm font-semibold text-white">Fiche contact</span>
                <button onClick={() => setSelected(null)} className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(255,255,255,0.1)" }}><X size={14} style={{ color: "white" }} /></button>
              </div>
              {/* Avatar + name */}
              <div className="px-5 py-5 text-center border-b" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
                <div className="w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold text-white mx-auto mb-3" style={{ background: avatarColor(selected.name) }}>{initials(selected.name)}</div>
                <div translate="no" className="font-bold text-base" style={{ color: "#1B2A4A" }}>{selected.name}</div>
                {selected.role && <div className="text-xs mt-0.5" style={{ color: "#56637F" }}>{selected.role}</div>}
                {selected.company && <div className="text-xs font-semibold mt-1" style={{ color: "#8F5400" }}>{selected.company}</div>}
                <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold mt-2" style={{ background: contactTypeColors[selected.type].bg, color: contactTypeColors[selected.type].text }}>{selected.type}</span>
              </div>
              {/* Contact info */}
              <div className="px-5 py-4 space-y-3 border-b" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
                {[
                  { icon: <Phone size={13} />, label: "Téléphone", val: selected.phone, key: "phone" },
                  ...(selected.whatsapp ? [{ icon: <Smartphone size={13} />, label: "WhatsApp", val: selected.whatsapp, key: "wa" }] : []),
                  { icon: <AtSign size={13} />, label: "Email", val: selected.email, key: "email" },
                  ...(selected.address ? [{ icon: <MapPin size={13} />, label: "Adresse", val: selected.address, key: "addr" }] : []),
                  ...(selected.website ? [{ icon: <Globe size={13} />, label: "Site web", val: selected.website, key: "web" }] : []),
                ].map(row => (
                  <div key={row.key} className="flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded flex items-center justify-center mt-0.5 flex-shrink-0" style={{ color: "#56637F" }}>{row.icon}</div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs mb-0.5" style={{ color: "#69758F" }}>{row.label}</div>
                      <div className="text-xs font-medium truncate" style={{ color: "#1B2A4A" }}>{row.val}</div>
                    </div>
                    <button onClick={() => copyToClipboard(row.val, row.key)} className="w-6 h-6 rounded flex items-center justify-center hover:bg-gray-100 flex-shrink-0">
                      {copiedId === row.key ? <CheckCheck size={11} style={{ color: "#2E8B57" }} /> : <Copy size={11} style={{ color: "#69758F" }} />}
                    </button>
                  </div>
                ))}
              </div>
              {/* Tags */}
              {selected.tags && selected.tags.length > 0 && (
                <div className="px-5 py-3 border-b" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
                  <div className="text-xs font-semibold mb-2" style={{ color: "#69758F" }}>Tags</div>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.tags.map(t => <span key={t} className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ background: "rgba(27,42,74,0.06)", color: "#1B2A4A" }}>{t}</span>)}
                  </div>
                </div>
              )}
              {/* Notes */}
              {selected.notes && (
                <div className="px-5 py-3 border-b" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
                  <div className="text-xs font-semibold mb-1.5" style={{ color: "#69758F" }}>Notes</div>
                  <p translate="no" className="text-xs leading-relaxed" style={{ color: "#56637F" }}>{selected.notes}</p>
                </div>
              )}
              {/* Actions */}
              <div className="px-5 py-4 flex gap-2">
                <button onClick={() => openEdit(selected)} className="flex-1 py-2 text-xs font-bold rounded-lg text-white" style={{ background: "#1B2A4A" }}>
                  Modifier
                </button>
                <button onClick={() => setConfirmDelete(selected.id)} className="flex-1 py-2 text-xs font-bold rounded-lg border" style={{ borderColor: "#C8321F", color: "#C8321F" }}>
                  Supprimer
                </button>
              </div>
            </Card>
          </div>
        )}
      </div>

      {confirmDelete !== null && (
        <ConfirmDialog
          message={`Supprimer "${contacts.find(c => c.id === confirmDelete)?.name}" de la liste des contacts ?`}
          onConfirm={() => handleDelete(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-lg shadow-2xl max-h-[92vh] overflow-y-auto">
            <div className="px-6 py-5 border-b flex items-center justify-between sticky top-0 bg-white z-10" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <h2 className="font-bold text-base" style={{ color: "#1B2A4A" }}>{editing ? "Modifier le contact" : "Nouveau contact"}</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={16} style={{ color: "#56637F" }} /></button>
            </div>
            <div className="p-6 space-y-4">
              {/* Type */}
              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: "#1B2A4A" }}>Type de contact</label>
                <div className="flex flex-wrap gap-2">
                  {(["Client", "Fournisseur", "Partenaire", "Staff", "Moniteur"] as ContactType[]).map(t => (
                    <button key={t} onClick={() => setForm(f => ({ ...f, type: t }))}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all"
                      style={{ background: form.type === t ? contactTypeColors[t].bg : "#EDF0F5", color: form.type === t ? contactTypeColors[t].text : "#56637F", border: form.type === t ? `1.5px solid ${contactTypeColors[t].text}50` : "1.5px solid transparent" }}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Nom complet <span style={{ color: "#C8321F" }}>*</span></label>
                  <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Prénom Nom" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Téléphone <span style={{ color: "#C8321F" }}>*</span></label>
                  <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="+216 XX XXX XXX" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>WhatsApp</label>
                  <input value={form.whatsapp || ""} onChange={e => setForm(f => ({ ...f, whatsapp: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="+216 XX XXX XXX" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Email</label>
                  <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="email@exemple.com" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Entreprise</label>
                  <input value={form.company || ""} onChange={e => setForm(f => ({ ...f, company: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Nom de l'entreprise" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Rôle / Fonction</label>
                  <input value={form.role || ""} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Ex: Directeur RH" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Adresse</label>
                  <input value={form.address || ""} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Ville, Gouvernorat" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Site web</label>
                  <input value={form.website || ""} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="www.exemple.tn" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1" style={{ color: "#1B2A4A" }}>Notes</label>
                  <textarea value={form.notes || ""} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none resize-none" placeholder="Informations complémentaires..." style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t flex gap-3 justify-end sticky bottom-0 bg-white" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <button onClick={() => setShowModal(false)} className="px-5 py-2.5 text-sm font-medium rounded-lg" style={{ background: "#EDF0F5", color: "#1B2A4A" }}>Annuler</button>
              <button onClick={handleSave} className="px-5 py-2.5 text-sm font-bold rounded-lg text-white flex items-center gap-2" style={{ background: "#F5A623", color: "#1B2A4A" }}>
                <Save size={14} /> {editing ? "Enregistrer" : "Ajouter"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
