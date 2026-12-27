/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { Info, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "./i18n/toast";
import { supabase } from "../../supabaseClient";
import { SiteSetting } from "./SiteSetting";
import { confirmAction } from "./shared";

const BOOKING_CAT_TITLES = ["Activités & Loisirs", "Location de Matériels", "Organisation d'Événements"];

export default function BookingOptionsPage() {
  const [categories, setCategories] = useState<{ title: string; options: string[] }[]>(
    BOOKING_CAT_TITLES.map(title => ({ title, options: [] }))
  );
  const [loading, setLoading] = useState(true);
  const [newItemInputs, setNewItemInputs] = useState<Record<string, string>>(
    Object.fromEntries(BOOKING_CAT_TITLES.map(t => [t, ""]))
  );
  const [saving, setSaving] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchOptions = async () => {
      const { data, error } = await supabase.from('booking_options').select('category, name').order('category').order('name');
      if (error) {
        toast.error("Erreur de chargement: " + error.message);
        // Use default data if table doesn't exist yet
        setCategories(BOOKING_CAT_TITLES.map(title => ({ title, options: [] })));
      } else if (data) {
        const grouped: Record<string, string[]> = {};
        BOOKING_CAT_TITLES.forEach(t => { grouped[t] = []; });
        data.forEach((row: { category: string; name: string }) => {
          if (!grouped[row.category]) grouped[row.category] = [];
          grouped[row.category].push(row.name);
        });
        setCategories(BOOKING_CAT_TITLES.map(title => ({ title, options: grouped[title] || [] })));
      }
      setLoading(false);
    };
    fetchOptions();
  }, []);

  const handleAddOption = async (catTitle: string) => {
    const name = (newItemInputs[catTitle] || "").trim();
    if (!name) return toast.error("Le nom est requis.");
    const allOptions = categories.flatMap(c => c.options);
    if (allOptions.includes(name)) return toast.error("Cette option existe déjà.");

    setSaving(prev => ({ ...prev, [catTitle]: true }));
    const { error } = await supabase.from('booking_options').insert([{ category: catTitle, name }]);
    setSaving(prev => ({ ...prev, [catTitle]: false }));

    if (error) {
      toast.error("Erreur d'ajout: " + error.message);
    } else {
      setCategories(prev => prev.map(c =>
        c.title === catTitle ? { ...c, options: [...c.options, name] } : c
      ));
      setNewItemInputs(prev => ({ ...prev, [catTitle]: "" }));
      toast.success(`"${name}" ajouté à ${catTitle}`);
    }
  };

  const handleDeleteOption = async (catTitle: string, optionName: string) => {
    const confirmed = await confirmAction(`Retirer « ${optionName} » du formulaire de réservation ?`);
    if (!confirmed) return;

    const { error } = await supabase.from('booking_options').delete().eq('name', optionName).eq('category', catTitle);
    if (error) {
      toast.error("Erreur de suppression: " + error.message);
    } else {
      setCategories(prev => prev.map(c =>
        c.title === catTitle ? { ...c, options: c.options.filter(o => o !== optionName) } : c
      ));
      toast.success(`"${optionName}" supprimé.`);
    }
  };

  if (loading) return <div className="text-center py-12 text-gray-400">Chargement des options...</div>;


  return (
    <div className="space-y-4">
      <SiteSetting name="max_people_per_day" title="Nombre maximum de personnes par jour" unit="personnes"
        help="Quand les réservations confirmées atteignent ce nombre, le site refuse la date. Laissez vide pour ne pas mettre de limite. Les demandes en attente et les locations de matériel seules ne comptent pas." />
      <div className="rounded-xl p-4 flex items-start gap-3" style={{ background: "rgba(245,166,35,0.06)", border: "1.5px solid rgba(245,166,35,0.2)" }}>
        <div className="mt-0.5"><Info size={16} style={{ color: "#8F5400" }} /></div>
        <div>
          <p className="text-sm font-semibold" style={{ color: "#1B2A4A" }}>Gestion du formulaire de réservation public</p>
          <p className="text-xs mt-0.5" style={{ color: "#56637F" }}>
            Les options ci-dessous sont affichées dans le formulaire <strong>"Votre Réservation"</strong> sur le site public. Ajoutez ou supprimez des options par catégorie.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {categories.map(cat => {
          const style = { color: "#1B2A4A", bg: "#fff", border: "rgba(27,42,74,0.14)" };
          return (
            <div key={cat.title} className="card overflow-hidden flex flex-col">
              {/* Header */}
              <div className="px-5 py-4 border-b" style={{ background: style.bg, borderColor: style.border }}>
                <div className="flex items-center gap-2.5">
                  <div>
                    <div className="font-bold text-sm" style={{ color: style.color }}>{cat.title}</div>
                    <div className="text-xs mt-0.5" style={{ color: "#56637F" }}>{cat.options.length} option{cat.options.length !== 1 ? "s" : ""}</div>
                  </div>
                </div>
              </div>

              {/* Add input */}
              <div className="px-4 pt-4 pb-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Nouvelle option..."
                    value={newItemInputs[cat.title] || ""}
                    onChange={e => setNewItemInputs(prev => ({ ...prev, [cat.title]: e.target.value }))}
                    onKeyDown={e => { if (e.key === "Enter") handleAddOption(cat.title); }}
                    className="flex-1 px-3 py-2 text-sm rounded-lg outline-none"
                    style={{ background: "#EDF0F5", border: `1.5px solid ${style.border}`, color: "#1B2A4A" }}
                  />
                  <button
                    onClick={() => handleAddOption(cat.title)}
                    disabled={saving[cat.title]}
                    className="w-9 h-9 rounded-lg flex items-center justify-center text-white flex-shrink-0 transition-opacity hover:opacity-80"
                    style={{ background: style.color }}
                    title="Ajouter"
                  >
                    {saving[cat.title] ? <RefreshCw size={14} className="animate-spin" /> : <Plus size={15} />}
                  </button>
                </div>
              </div>

              {/* Options list */}
              <div className="px-4 pb-4 flex-1 overflow-y-auto" style={{ maxHeight: "320px" }}>
                {cat.options.length === 0 ? (
                  <div className="text-center py-8 text-xs" style={{ color: "#69758F" }}>
                    Aucune option. Ajoutez-en une ci-dessus.
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {cat.options.map(opt => (
                      <div
                        key={opt}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg group"
                        style={{ background: "#F8F9FB", border: "1px solid rgba(27,42,74,0.05)" }}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: style.color }} />
                          <span className="text-sm truncate" style={{ color: "#1B2A4A" }}>{opt}</span>
                        </div>
                        <button
                          onClick={() => handleDeleteOption(cat.title, opt)}
                          className="w-6 h-6 rounded flex items-center justify-center hover:bg-red-50 transition-all flex-shrink-0"
                          title="Supprimer"
                        >
                          <Trash2 size={12} style={{ color: "#C8321F" }} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
