/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { toast } from "./i18n/toast";
import { SiteSetting } from "./SiteSetting";
import { supabase } from "../../supabaseClient";
import { confirmAction } from "./shared";

const PACK_STYLE = { color: "#1B2A4A", bg: "#EDF0F5", border: "rgba(27,42,74,0.14)" };

export default function PacksPage() {
  const [packStates, setPackStates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPackForm, setNewPackForm] = useState({ tier: "", tagline: "", description: "", selectedActivities: [] as string[], price: 0, badge: "" });

  const [activitiesList, setActivitiesList] = useState<string[]>([]);
  const [newActivityInput, setNewActivityInput] = useState("");


  const fetchPacksAndActivities = async () => {
    // Fetch packs
    const { data } = await supabase.from('packs').select('*').order('price', { ascending: true });
    if (data && data.length > 0) {
      setPackStates(data.map(p => ({
        ...p,
        style: PACK_STYLE,
        features: Array.isArray(p.features) ? p.features : []
      })));
    } else {
      setPackStates([]);
    }

    // Fetch activities
    const { data: acts } = await supabase.from('activities').select('title');
    if (acts && acts.length > 0) {
      const uniqueTitles = Array.from(new Set(acts.map((a: any) => a.title).filter(Boolean))) as string[];
      setActivitiesList(uniqueTitles);
    } else {
      const defaults = [
        "Accrobranche", "Tyrolienne", "Kayak", "Paintball",
        "Mur d'escalade", "Tir à l'arc", "Team Building", "Séminaire",
        "Geo-searching", "Billards Japonais", "Twister Géant", "Jeu d'équilibre",
        "Atelier Robotique", "Jeux des fléchettes", "Jeux de labyrinthe", "Animation",
        "Camping", "Jeu d'entonnoire", "Jeu d'écrou"
      ];
      setActivitiesList(defaults);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPacksAndActivities();
  }, []);

  const handleAddNewActivity = async () => {
    const actName = newActivityInput.trim();
    if (!actName) return toast.error("Le nom de l'activité est requis.");
    if (activitiesList.includes(actName)) return toast.error("Cette activité existe déjà.");

    const { error } = await supabase.from('activities').insert([{
      title: actName,
      category: 'Aventure',
      description: ''
    }]);

    if (error) {
      toast.error("Erreur lors de l'ajout : " + error.message);
    } else {
      setActivitiesList(prev => [...prev, actName]);
      setNewActivityInput("");
      toast.success(`Activité "${actName}" ajoutée.`);
    }
  };

  const handleDeleteActivity = async (activityName: string) => {
    const confirmed = confirmAction(`Supprimer l'activité « ${activityName} » partout, y compris de la page Activités et du site ?`);
    if (!confirmed) return;

    const { error } = await supabase.from('activities').delete().eq('title', activityName);
    if (error) {
      toast.error("Erreur de suppression : " + error.message);
    } else {
      setActivitiesList(prev => prev.filter(a => a !== activityName));
      // Remove from selected packs description if it was there
      setPackStates(prev => prev.map(p => {
        const current = (p.description || "").split(" + ").filter(Boolean);
        if (current.includes(activityName)) {
          const updated = current.filter(a => a !== activityName);
          return { ...p, description: updated.join(" + ") };
        }
        return p;
      }));
      toast.success(`Activité "${activityName}" supprimée.`);
    }
  };

  const updateFeatureLabel = (packIdx: number, featIdx: number, val: string) => {
    setPackStates(prev => prev.map((p, i) => i === packIdx ? { ...p, features: p.features.map((f: any, fi: number) => fi === featIdx ? { ...f, label: val } : f) } : p));
  };
  const toggleFeatureIncluded = (packIdx: number, featIdx: number) => {
    setPackStates(prev => prev.map((p, i) => i === packIdx ? { ...p, features: p.features.map((f: any, fi: number) => fi === featIdx ? { ...f, included: !f.included } : f) } : p));
  };
  const addFeature = (packIdx: number) => {
    setPackStates(prev => prev.map((p, i) => i === packIdx ? { ...p, features: [...p.features, { label: "Nouvelle fonctionnalité", included: true }] } : p));
  };
  const removeFeature = (packIdx: number, featIdx: number) => {
    setPackStates(prev => prev.map((p, i) => i === packIdx ? { ...p, features: p.features.filter((_: any, fi: number) => fi !== featIdx) } : p));
  };

  const deletePack = async (packIdx: number) => {
    const pack = packStates[packIdx];
    const confirmed = confirmAction(`Supprimer définitivement le pack ${pack.tier} ?`);
    if (!confirmed) return;
    const { error } = await supabase.from('packs').delete().eq('id', pack.id);
    if (error) {
      toast.error("Erreur lors de la suppression : " + error.message);
    } else {
      toast.success(`Pack ${pack.tier} supprimé.`);
      setPackStates(prev => prev.filter((_, i) => i !== packIdx));
    }
  };

  const savePack = async (packIdx: number) => {
    const pack = packStates[packIdx];
    const selectedActivitiesCount = (pack.description || "").split(" + ").filter(Boolean).length;
    const { error } = await supabase.from('packs').update({
      price: pack.price,
      tagline: pack.tagline,
      description: pack.description,
      games_count: selectedActivitiesCount,
      badge: pack.badge,
      features: pack.features
    }).eq('id', pack.id);

    if (error) {
      toast.error("Erreur: " + error.message);
    } else {
      toast.success(`Pack ${pack.tier} enregistré avec succès !`);
    }
  };

  const handleAddPackSubmit = async () => {
    if (!newPackForm.tier.trim()) return toast.error("Le nom du pack est requis.");

    const description = newPackForm.selectedActivities.join(" + ");
    const gamesCount = newPackForm.selectedActivities.length;

    const { data, error } = await supabase.from('packs').insert([{
      tier: newPackForm.tier.trim().toUpperCase(),
      tagline: newPackForm.tagline.trim(),
      description: description,
      price: newPackForm.price,
      games_count: gamesCount,
      badge: newPackForm.badge.trim(),
      features: []
    }]).select().single();

    if (error) {
      if (error.code === '23505') {
        toast.error("Erreur: Ce nom de pack (Tier) existe déjà ! Veuillez en choisir un autre.");
      } else {
        toast.error("Erreur lors de la création du pack: " + error.message);
      }
    } else if (data) {
      toast.success("Pack créé !");
      setPackStates(prev => [...prev, {
        ...data,
        style: PACK_STYLE,
        features: []
      }]);
      setShowAddModal(false);
      setNewPackForm({ tier: "", tagline: "", description: "", selectedActivities: [], price: 0, badge: "" });
    }
  };

  if (loading) return <div className="text-center py-10">Chargement...</div>;

  return (
    <div className="space-y-4 relative">
      <div className="flex justify-end">
        <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}>
          <Plus size={15} /> Ajouter un Pack
        </button>
      </div>

      {packStates.length === 0 && (
        <div className="text-center py-10 bg-white rounded-xl shadow-sm border border-gray-100">
          <p className="text-gray-500 mb-4">Aucun pack pour l'instant. Ajoutez le premier : il apparaîtra sur le site.</p>
        </div>
      )}

      <SiteSetting name="pack_price_unit" title="Prix affichés sur le site"
        help="Le site affiche « À partir de » suivi du prix de chaque pack. Précisez si ce prix est par personne ou pour tout le groupe, pour éviter les malentendus."
        options={[["", "À partir de X TND, sans précision"], ["person", "À partir de X TND par personne"], ["group", "À partir de X TND par groupe"], ["hidden", "Prix sur demande"]]} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {packStates.map((pack, packIdx) => (
          <div key={pack.id} className="card overflow-hidden">
            <div className="px-5 py-4 border-b" style={{ background: pack.style.bg, borderColor: pack.style.border }}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <svg viewBox="0 0 300 120" width="58" height="34" aria-hidden="true"><path d={`M10 120 L88 ${[91, 76, 60][Math.min(packIdx, 2)]} L112 ${[103, 88, 72][Math.min(packIdx, 2)]} L170 ${[74, 44, 12][Math.min(packIdx, 2)]} L232 ${[91, 71, 51][Math.min(packIdx, 2)]} L292 120 Z`} fill="#F5A623" /></svg>
                  <div>
                    <div className="font-bold text-base" style={{ color: pack.style.color }}>Pack {pack.tier}</div>
                    <div className="text-xs mt-0.5" style={{ color: "#56637F" }}>{pack.tagline}</div>
                  </div>
                </div>
                <button
                  onClick={() => deletePack(packIdx)}
                  title="Supprimer ce pack"
                  className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors hover:bg-red-50 shrink-0"
                  style={{ border: "1.5px solid rgba(200,50,31,0.25)", color: "#C8321F" }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Prix (TND)</label>
                  <input type="number" value={pack.price || ""} onChange={e => setPackStates(prev => prev.map((p, i) => i === packIdx ? { ...p, price: Number(e.target.value) } : p))} className="w-full px-3 py-2 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A", }} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Nombre de jeux</label>
                  <div className="w-full px-3 py-2 text-sm rounded-lg flex items-center gap-2" style={{ background: pack.style.bg, border: `1.5px solid ${pack.style.border}`, color: pack.style.color, fontWeight: 700 }}>
                    <span style={{ fontSize: "18px", lineHeight: 1 }}>{(pack.description || "").split(" + ").filter(Boolean).length}</span>
                    <span className="text-xs font-medium" style={{ color: "#56637F", fontWeight: 400 }}>activité{(pack.description || "").split(" + ").filter(Boolean).length !== 1 ? "s" : ""} sélectionnée{(pack.description || "").split(" + ").filter(Boolean).length !== 1 ? "s" : ""}</span>
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Slogan / Tagline</label>
                <input value={pack.tagline || ""} onChange={e => setPackStates(prev => prev.map((p, i) => i === packIdx ? { ...p, tagline: e.target.value } : p))} className="w-full px-3 py-2 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: "#56637F" }}>Types d'activités incluses</label>
                
                {/* Form to add custom activity */}
                <div className="flex gap-1.5 mb-2.5">
                  <input
                    type="text"
                    placeholder="Nouvelle activité..."
                    value={newActivityInput}
                    onChange={e => setNewActivityInput(e.target.value)}
                    className="flex-1 px-2.5 py-1.5 text-xs rounded-lg outline-none"
                    style={{ background: "#EDF0F5", border: "1px solid rgba(27,42,74,0.1)", color: "#1B2A4A" }}
                  />
                  <button
                    onClick={handleAddNewActivity}
                    className="px-3 py-1.5 text-xs font-bold rounded-lg text-white"
                    style={{ background: "#1B2A4A" }}
                  >
                    + Ajouter
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5 p-3 rounded-lg max-h-48 overflow-y-auto" style={{ background: "#EDF0F5" }}>
                  {activitiesList.map(act => {
                    const selected = (pack.description || "").split(" + ").filter(Boolean).includes(act);
                    return (
                      <div key={act} className="flex items-center justify-between gap-1.5 p-1 rounded transition-colors" style={{ background: selected ? pack.style.color + "20" : "transparent" }}>
                        <label className="flex items-center gap-1.5 text-xs cursor-pointer select-none truncate flex-1" style={{ color: selected ? pack.style.color : "#56637F", fontWeight: selected ? 600 : 400 }}>
                          <input type="checkbox" checked={selected} onChange={() => {
                            const current = (pack.description || "").split(" + ").filter(Boolean);
                            const updated = selected ? current.filter((a) => a !== act) : [...current, act];
                            setPackStates(prev => prev.map((p, i) => i === packIdx ? { ...p, description: updated.join(" + ") } : p));
                          }} style={{ accentColor: pack.style.color }} />
                          <span className="truncate">{act}</span>
                        </label>
                        <button
                          onClick={() => handleDeleteActivity(act)}
                          className="w-5 h-5 rounded flex items-center justify-center hover:bg-red-50 text-red-500 opacity-60 hover:opacity-100 transition-opacity flex-shrink-0"
                          title="Supprimer cette activité"
                        >
                          <Trash2 size={10} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Badge (ex: PREMIUM, POPULAIRE)</label>
                <input value={pack.badge || ""} onChange={e => setPackStates(prev => prev.map((p, i) => i === packIdx ? { ...p, badge: e.target.value } : p))} className="w-full px-3 py-2 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: "#56637F" }}>Fonctionnalités</label>
                {pack.features.map((f: any, fi: number) => (
                  <div key={fi} className="flex items-center gap-2 mb-2">
                    <input type="checkbox" checked={f.included} onChange={() => toggleFeatureIncluded(packIdx, fi)} style={{ accentColor: pack.style.color }} title="Inclus ?" />
                    <input value={f.label} onChange={e => updateFeatureLabel(packIdx, fi, e.target.value)} className="flex-1 px-3 py-1.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: f.included ? "#1B2A4A" : "#69758F", textDecoration: f.included ? "none" : "line-through" }} />
                    <button onClick={() => removeFeature(packIdx, fi)} className="w-6 h-6 rounded flex items-center justify-center hover:bg-red-50"><X size={11} style={{ color: "#C8321F" }} /></button>
                  </div>
                ))}
                <button onClick={() => addFeature(packIdx)} className="flex items-center gap-1.5 text-xs font-medium mt-2" style={{ color: pack.style.color }}><Plus size={13} /> Ajouter une fonctionnalité</button>
              </div>
              <button onClick={() => savePack(packIdx)}
                className="a-btn a-btn-amber w-full mt-4">
                Enregistrer ce pack
              </button>
            </div>
          </div>
        ))}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-fade-up max-h-[90vh] flex flex-col">
            <div className="px-6 py-5 border-b flex items-center justify-between" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <h3 className="text-lg font-bold" style={{ color: "#1B2A4A" }}>Ajouter un nouveau pack</h3>
              <button onClick={() => setShowAddModal(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={16} style={{ color: "#56637F" }} /></button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Nom du pack / Tier (ex: BRONZE)</label>
                <input value={newPackForm.tier} onChange={e => setNewPackForm({ ...newPackForm, tier: e.target.value })} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} placeholder="Nom..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Prix initial (TND)</label>
                  <input type="number" value={newPackForm.price || ""} onChange={e => setNewPackForm({ ...newPackForm, price: Number(e.target.value) })} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} placeholder="Prix..." />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Nombre de jeux</label>
                  <div className="w-full px-3 py-2.5 text-sm rounded-lg flex items-center gap-2" style={{ background: "rgba(245,166,35,0.08)", border: "1.5px solid rgba(245,166,35,0.3)", color: "#8F5400", fontWeight: 700 }}>
                    <span style={{ fontSize: "18px", lineHeight: 1 }}>{newPackForm.selectedActivities.length}</span>
                    <span className="text-xs font-medium" style={{ color: "#56637F", fontWeight: 400 }}>activité{newPackForm.selectedActivities.length !== 1 ? "s" : ""} sélectionnée{newPackForm.selectedActivities.length !== 1 ? "s" : ""}</span>
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Slogan / Tagline (courte phrase)</label>
                <input value={newPackForm.tagline} onChange={e => setNewPackForm({ ...newPackForm, tagline: e.target.value })} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} placeholder="Slogan..." />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "#56637F" }}>Badge (ex: PREMIUM, optionnel)</label>
                <input value={newPackForm.badge} onChange={e => setNewPackForm({ ...newPackForm, badge: e.target.value })} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} placeholder="Badge..." />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: "#56637F" }}>Types d'activités incluses</label>
                <div className="grid grid-cols-2 gap-1.5 p-3 rounded-lg max-h-48 overflow-y-auto" style={{ background: "#EDF0F5" }}>
                  {activitiesList.map(act => {
                    const selected = newPackForm.selectedActivities.includes(act);
                    return (
                      <div key={act} className="flex items-center justify-between gap-1.5 p-1 rounded transition-colors" style={{ background: selected ? "rgba(245,166,35,0.15)" : "transparent" }}>
                        <label className="flex items-center gap-1.5 text-xs cursor-pointer select-none truncate flex-1" style={{ color: selected ? "#F5A623" : "#56637F", fontWeight: selected ? 600 : 400 }}>
                          <input type="checkbox" checked={selected} onChange={() => {
                            const updated = selected
                              ? newPackForm.selectedActivities.filter(a => a !== act)
                              : [...newPackForm.selectedActivities, act];
                            setNewPackForm({ ...newPackForm, selectedActivities: updated });
                          }} style={{ accentColor: "#F5A623" }} />
                          <span className="truncate">{act}</span>
                        </label>
                        <button
                          onClick={() => handleDeleteActivity(act)}
                          className="w-5 h-5 rounded flex items-center justify-center hover:bg-red-50 text-red-500 opacity-60 hover:opacity-100 transition-opacity flex-shrink-0"
                          title="Supprimer cette activité"
                        >
                          <Trash2 size={10} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t flex items-center justify-end gap-3 shrink-0" style={{ background: "#FAFAFB", borderColor: "rgba(27,42,74,0.08)" }}>
              <button onClick={() => setShowAddModal(false)} className="px-5 py-2.5 text-sm font-medium rounded-lg" style={{ background: "#E8EBF0", color: "#1B2A4A" }}>Annuler</button>
              <button onClick={handleAddPackSubmit} className="px-5 py-2.5 text-sm font-bold rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}>Créer le pack</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
