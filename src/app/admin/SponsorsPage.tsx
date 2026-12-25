import { useEffect, useState } from "react";
import { ExternalLink, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../supabaseClient";
import { Card, ConfirmDialog, must } from "./shared";

type SponsorTier = "Or" | "Argent" | "Bronze" | "Partenaire";

const sponsorTierColors: Record<SponsorTier, { bg: string; text: string; border: string }> = {
  "Or": { bg: "rgba(245,166,35,0.12)", text: "#8F5400", border: "rgba(245,166,35,0.4)" },
  "Argent": { bg: "rgba(107,114,128,0.1)", text: "#4B5563", border: "rgba(107,114,128,0.3)" },
  "Bronze": { bg: "rgba(180,120,60,0.1)", text: "#7C5C3A", border: "rgba(180,120,60,0.3)" },
  "Partenaire": { bg: "rgba(59,76,116,0.1)", text: "#3B4C74", border: "rgba(59,76,116,0.3)" },
};

interface Sponsor { id: number; name: string; logo: string; tier: SponsorTier; website: string; description: string; active: boolean; since: string; }

export default function SponsorsPage() {
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Sponsor | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const emptyForm = { name: '', logo: '🏢', tier: 'Partenaire' as SponsorTier, website: '', description: '', active: true, since: '' };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => { fetchSponsors(); }, []);

  const fetchSponsors = async () => {
    const { data } = await supabase.from('sponsors').select('*').order('id', { ascending: true });
    if (data && data.length > 0) setSponsors(data.map((s: any) => ({ id: s.id, name: s.name, logo: s.logo, tier: s.tier as SponsorTier, website: s.website || '', description: s.description || '', active: s.active, since: s.since || '' })));
    else setSponsors([]);
  };

  const openAdd = () => { setEditing(null); setForm(emptyForm); setShowModal(true); };
  const openEdit = (s: Sponsor) => { setEditing(s); setForm({ ...s }); setShowModal(true); };

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error('Nom requis.'); return; }
    try {
      const payload = { name: form.name, logo: form.logo, tier: form.tier, website: form.website, description: form.description, active: form.active, since: form.since };
      if (editing) {
        await must(supabase.from('sponsors').update(payload).eq('id', editing.id));
        toast.success(`Sponsor "${form.name}" mis à jour !`);
      } else {
        await must(supabase.from('sponsors').insert([payload]));
        toast.success(`Sponsor "${form.name}" ajouté !`);
      }
      setShowModal(false);
      fetchSponsors();
    } catch (e: any) { toast.error(e.message); }
  };

  const toggleActive = async (s: Sponsor) => {
    const { error } = await supabase.from('sponsors').update({ active: !s.active }).eq('id', s.id);
    if (error) toast.error(error.message);
    fetchSponsors();
  };

  const handleDelete = async (id: number) => {
    const { error } = await supabase.from('sponsors').delete().eq('id', id);
    setConfirmDelete(null);
    if (error) { toast.error(error.message); return; }
    toast.success('Sponsor supprimé.');
    fetchSponsors();
  };

  const tierOrder: SponsorTier[] = ['Or', 'Argent', 'Bronze', 'Partenaire'];
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex gap-3">
          {tierOrder.map(tier => {
            const count = sponsors.filter(s => s.tier === tier && s.active).length;
            return (
              <div key={tier} className="px-4 py-2 rounded-xl flex items-center gap-2" style={{ background: sponsorTierColors[tier].bg, border: `1px solid ${sponsorTierColors[tier].border}` }}>
                <span className="text-sm font-bold" style={{ color: sponsorTierColors[tier].text }}>{tier}</span>
                <span className="w-5 h-5 rounded-full text-xs font-bold flex items-center justify-center text-white" style={{ background: sponsorTierColors[tier].text }}>{count}</span>
              </div>
            );
          })}
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}>
          <Plus size={15} /> Ajouter un sponsor
        </button>
      </div>
      {tierOrder.map(tier => {
        const tierSponsors = sponsors.filter(s => s.tier === tier);
        if (!tierSponsors.length) return null;
        return (
          <div key={tier}>
            <h3 className="text-xs font-bold uppercase tracking-widest mb-3 flex items-center gap-2" style={{ color: sponsorTierColors[tier].text }}>
              <div className="h-px flex-1" style={{ background: sponsorTierColors[tier].border }} />
              Niveau {tier}
              <div className="h-px flex-1" style={{ background: sponsorTierColors[tier].border }} />
            </h3>
            <div className={`grid gap-4 ${tier === 'Or' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
              {tierSponsors.map(s => (
                <Card key={s.id} className={`overflow-hidden hover:shadow-[0_4px_20px_rgba(0,0,0,0.1)] transition-shadow ${!s.active ? 'opacity-60' : ''}`}
                  style={{ border: `1px solid ${sponsorTierColors[s.tier].border}` }}>
                  <div className="px-5 py-4 flex items-center gap-4" style={{ background: sponsorTierColors[s.tier].bg }}>
                    <div className="text-4xl w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: 'white', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>{s.logo}</div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-base" style={{ color: '#1B2A4A' }}>{s.name}</div>
                      <div className="text-xs mt-0.5" style={{ color: '#56637F' }}>Sponsor depuis {s.since}</div>
                      <a href={`https://${s.website}`} target="_blank" rel="noopener" className="text-xs flex items-center gap-1 mt-1" style={{ color: sponsorTierColors[s.tier].text }}>
                        <ExternalLink size={10} /> {s.website}
                      </a>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold" style={{ background: sponsorTierColors[s.tier].bg, color: sponsorTierColors[s.tier].text, border: `1px solid ${sponsorTierColors[s.tier].border}` }}>{s.tier}</span>
                  </div>
                  <div className="p-4">
                    <p className="text-xs leading-relaxed mb-4" style={{ color: '#56637F' }}>{s.description}</p>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <button onClick={() => toggleActive(s)} className="w-10 h-5 rounded-full relative transition-colors" style={{ background: s.active ? '#2E8B57' : '#E8EBF0' }}>
                          <div className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-all" style={{ left: s.active ? 'calc(100% - 18px)' : 2 }} />
                        </button>
                        <span className="text-xs font-medium" style={{ color: s.active ? '#1F6B40' : '#69758F' }}>{s.active ? 'Actif' : 'Inactif'}</span>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => openEdit(s)} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-blue-50"><Pencil size={13} style={{ color: '#3B4C74' }} /></button>
                        <button onClick={() => setConfirmDelete(s.id)} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50"><Trash2 size={13} style={{ color: '#C8321F' }} /></button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        );
      })}
      {confirmDelete !== null && (
        <ConfirmDialog message={`Supprimer "${sponsors.find(s => s.id === confirmDelete)?.name}" ?`}
          onConfirm={() => handleDelete(confirmDelete!)}
          onCancel={() => setConfirmDelete(null)} />
      )}
      {showModal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-md shadow-2xl" style={{ fontFamily: 'Inter, sans-serif' }}>
            <div className="px-6 py-5 border-b flex items-center justify-between" style={{ borderColor: 'rgba(27,42,74,0.08)' }}>
              <h2 className="font-bold text-base" style={{ color: '#1B2A4A' }}>{editing ? 'Modifier le sponsor' : 'Nouveau sponsor'}</h2>
              <button onClick={() => setShowModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={16} style={{ color: '#56637F' }} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div><label className="block text-xs font-semibold mb-1" style={{ color: '#1B2A4A' }}>Emoji logo</label><input value={form.logo} onChange={e => setForm(f => ({ ...f, logo: e.target.value }))} className="w-full px-3 py-2.5 text-2xl text-center rounded-lg outline-none" style={{ background: '#EDF0F5', border: 'none' }} /></div>
                <div className="col-span-2"><label className="block text-xs font-semibold mb-1" style={{ color: '#1B2A4A' }}>Nom <span style={{ color: '#C8321F' }}>*</span></label><input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: '#EDF0F5', border: 'none', color: '#1B2A4A' }} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-semibold mb-1.5" style={{ color: '#1B2A4A' }}>Niveau</label><select value={form.tier} onChange={e => setForm(f => ({ ...f, tier: e.target.value as SponsorTier }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: '#EDF0F5', border: 'none', color: '#1B2A4A' }}>{tierOrder.map(t => <option key={t}>{t}</option>)}</select></div>
                <div><label className="block text-xs font-semibold mb-1.5" style={{ color: '#1B2A4A' }}>Sponsor depuis</label><input value={form.since} onChange={e => setForm(f => ({ ...f, since: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Jan 2024" style={{ background: '#EDF0F5', border: 'none', color: '#1B2A4A' }} /></div>
              </div>
              <div><label className="block text-xs font-semibold mb-1.5" style={{ color: '#1B2A4A' }}>Site web</label><input value={form.website} onChange={e => setForm(f => ({ ...f, website: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="www.exemple.tn" style={{ background: '#EDF0F5', border: 'none', color: '#1B2A4A' }} /></div>
              <div><label className="block text-xs font-semibold mb-1.5" style={{ color: '#1B2A4A' }}>Description</label><textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none resize-none" style={{ background: '#EDF0F5', border: 'none', color: '#1B2A4A' }} /></div>
            </div>
            <div className="px-6 py-4 border-t flex gap-3 justify-end" style={{ borderColor: 'rgba(27,42,74,0.08)' }}>
              <button onClick={() => setShowModal(false)} className="px-5 py-2.5 text-sm font-medium rounded-lg" style={{ background: '#EDF0F5', color: '#1B2A4A' }}>Annuler</button>
              <button onClick={handleSave} className="px-5 py-2.5 text-sm font-bold rounded-lg text-white" style={{ background: '#F5A623', color: '#1B2A4A' }}><Save size={14} className="inline mr-1.5" />{editing ? 'Enregistrer' : 'Ajouter'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
