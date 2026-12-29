/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Check, CreditCard, PiggyBank, Plus, Trash2, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { YEAR, shortMonth, tr } from "./i18n";
import { toast } from "./i18n/toast";
import { supabase } from "../../supabaseClient";
import { ExportButtons } from "./ExportButtons";
import { CreditList, isCredit } from "./Credits";
import { Card, ConfirmDialog, downloadCsv } from "./shared";

const NEED_SQL = "Pour utiliser les dates limites, lancez d'abord email_design.sql dans Supabase.";

export default function FinancesPage({ adding = false }: { adding?: boolean }) {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [typeFilter, setTypeFilter] = useState("Tous");
  const [statusFilter, setStatusFilter] = useState("Tous");
  const [showAddTx, setShowAddTx] = useState(adding);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [txForm, setTxForm] = useState({ type: (adding ? "depense" : "recette") as "recette" | "depense", category: adding ? "Autre" : "Réservation", label: "", amount: "", status: (adding ? "En attente" : "Payé") as "Payé" | "En attente" | "Annulé", due: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchTransactions(); }, []);

  const fetchTransactions = async () => {
    const { data, error } = await supabase.from('transactions').select('*').order('created_at', { ascending: false });
    if (error) toast.error("Chargement impossible : " + error.message);
    setTransactions(data ?? []);
    setLoading(false);
  };

  const totalRecettes = transactions.filter(t => t.type === "recette" && t.status === "Payé").reduce((s, t) => s + Number(t.amount), 0);
  const totalDepenses = transactions.filter(t => t.type === "depense" && t.status === "Payé").reduce((s, t) => s + Number(t.amount), 0);
  const benefice = totalRecettes - totalDepenses;
  const enAttente = transactions.filter(t => t.status === "En attente").reduce((s, t) => s + Number(t.amount), 0);

  const filtered = transactions.filter(t => {
    const matchType = typeFilter === "Tous" || (typeFilter === "Recettes" && t.type === "recette") || (typeFilter === "Dépenses" && t.type === "depense");
    const matchStatus = statusFilter === "Tous" || t.status === statusFilter;
    return matchType && matchStatus;
  });

  const handleAddTx = async () => {
    if (!txForm.label.trim() || !txForm.amount) { toast.error("Libellé et montant requis."); return; }
    const newTx = {
      type: txForm.type,
      category: txForm.category,
      label: txForm.label,
      amount: Number(txForm.amount),
      date: new Date().toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }),
      status: txForm.status,
      ...(isCredit(txForm) && txForm.due ? { due_date: txForm.due } : {}),
    };
    const { data, error } = await supabase.from('transactions').insert([newTx]).select();
    if (!error && data) {
      setTransactions(prev => [data[0], ...prev]);
      setTxForm({ type: "recette", category: "Réservation", label: "", amount: "", status: "Payé", due: "" });
      setShowAddTx(false);
      toast.success("Transaction enregistrée !");
    } else if (/due_date/.test(error?.message ?? "")) {
      toast.error(NEED_SQL);
    } else {
      toast.error("Erreur: " + error?.message);
    }
  };

  const setDue = async (id: string, due: string) => {
    const { error } = await supabase.from('transactions').update({ due_date: due || null }).eq('id', id);
    if (error) { toast.error(/due_date/.test(error.message) ? NEED_SQL : "Erreur: " + error.message); return; }
    setTransactions(prev => prev.map(t => t.id === id ? { ...t, due_date: due || null } : t));
    toast.success("Date limite enregistrée");
  };

  const deleteTx = async (id: string) => {
    const { error } = await supabase.from('transactions').delete().eq('id', id);
    if (!error) {
      setTransactions(prev => prev.filter(t => t.id !== id));
      setConfirmDelete(null);
      toast.success("Transaction supprimée.");
    } else {
      toast.error("Erreur: " + error?.message);
    }
  };

  const markPaid = async (id: string) => {
    const { error } = await supabase.from('transactions').update({ status: 'Payé' }).eq('id', id);
    if (!error) {
      setTransactions(prev => prev.map(t => t.id === id ? { ...t, status: "Payé" } : t));
      toast.success("Transaction marquée comme payée !");
    } else {
      toast.error("Erreur: " + error?.message);
    }
  };

  // Mouvements payés de l'année en cours, selon leur date d'enregistrement
  const currentYear = new Date().getFullYear();
  const dynamicFinanceMonthly = YEAR.map(i => {
    const sum = (type: string) => transactions
      .filter(t => t.type === type && t.status === "Payé")
      .filter(t => { const d = new Date(t.created_at); return d.getFullYear() === currentYear && d.getMonth() === i; })
      .reduce((s, t) => s + Number(t.amount), 0);
    return { month: shortMonth(i), recettes: sum("recette"), depenses: sum("depense") };
  });

  if (loading) return <div className="flex items-center justify-center py-20 text-sm" style={{ color: "#56637F" }}>Chargement des finances...</div>;

  const catColors: Record<string, string> = {
    "Réservation": "#F5A623", "Pack Gold": "#F5A623", "Matériel": "#3B4C74",
    "Salaires": "#6C7BA0", "Entretien": "#6C7BA0", "Marketing": "#C97A08",
    "Fournitures": "#6B7280",
  };

  return (
    <div className="space-y-5">
      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Revenus encaissés", val: `${totalRecettes.toLocaleString("fr-FR")} TND`, icon: <ArrowUpRight size={20} />, iconBg: "rgba(46,139,87,0.12)", iconColor: "#2E8B57" },
          { label: "Dépenses totales", val: `${totalDepenses.toLocaleString("fr-FR")} TND`, icon: <ArrowDownLeft size={20} />, iconBg: "rgba(200,50,31,0.1)", iconColor: "#C8321F" },
          { label: "Bénéfice net", val: `${benefice.toLocaleString("fr-FR")} TND`, icon: <PiggyBank size={20} />, iconBg: "rgba(245,166,35,0.12)", iconColor: "#F5A623" },
          { label: "En attente", val: `${enAttente.toLocaleString("fr-FR")} TND`, icon: <CreditCard size={20} />, iconBg: "rgba(59,76,116,0.1)", iconColor: "#3B4C74" },
        ].map(kpi => (
          <Card key={kpi.label} className="p-5 hover:shadow-[0_4px_20px_rgba(0,0,0,0.1)] transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: kpi.iconBg }}>
                <span style={{ color: kpi.iconColor }}>{kpi.icon}</span>
              </div>
            </div>
            <div className="text-xl font-bold mb-0.5" style={{ color: "#1B2A4A", }}>{kpi.val}</div>
            <div className="text-xs" style={{ color: "#56637F" }}>{kpi.label}</div>
          </Card>
        ))}
      </div>

      <CreditList credits={transactions.filter(isCredit)} onPaid={markPaid} onDue={setDue}
        onAdd={() => { setTxForm({ type: "depense", category: "Autre", label: "", amount: "", status: "En attente", due: "" }); setShowAddTx(true); }} />

      {/* Revenue vs Expenses chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-sm" style={{ color: "#1B2A4A" }}>Revenus vs Dépenses {currentYear}</h3>
            <div className="flex gap-3 text-xs">
              <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full" style={{ background: "#2E8B57" }} /><span style={{ color: "#56637F" }}>Revenus</span></div>
              <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded-full" style={{ background: "#C8321F" }} /><span style={{ color: "#56637F" }}>Dépenses</span></div>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={dynamicFinanceMonthly} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(27,42,74,0.05)" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#56637F" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#56637F" }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "white", border: "1px solid rgba(27,42,74,0.1)", borderRadius: 8, fontSize: 12 }} formatter={(v: number) => [tr(`${v.toLocaleString("fr-FR")} TND`)]} />
              <Bar dataKey="recettes" name={tr("Revenus")} fill="#2E8B57" radius={[4, 4, 0, 0]} />
              <Bar dataKey="depenses" name={tr("Dépenses")} fill="#C8321F" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5">
          <h3 className="font-semibold text-sm mb-4" style={{ color: "#1B2A4A" }}>Répartition dépenses</h3>
          <div className="space-y-3">
          {(() => {
            const cats = ["Salaires", "Matériel", "Entretien", "Marketing", "Fournitures", "Autre"];
            const breakdown = cats.map(cat => ({
              cat,
              amount: transactions
                .filter(t => t.type === "depense" && t.category === cat && t.status === "Payé")
                .reduce((s, t) => s + Number(t.amount), 0),
            })).filter(x => x.amount > 0);
            const total = breakdown.reduce((s, x) => s + x.amount, 0) || 1;
            return breakdown.map(item => (
              <div key={item.cat}>
                <div className="flex justify-between text-xs mb-1">
                  <span style={{ color: "#1B2A4A" }}>{item.cat}</span>
                  <span className="font-semibold font-mono" style={{ color: "#56637F" }}>{item.amount.toLocaleString("fr-FR")} TND</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: "#EDF0F5" }}>
                  <div className="h-full rounded-full" style={{ width: `${Math.round((item.amount / total) * 100)}%`, background: catColors[item.cat] || "#1B2A4A" }} />
                </div>
              </div>
            ));
          })()}
          </div>
          <div className="mt-4 pt-4 border-t" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
            <div className="flex justify-between text-xs font-semibold">
              <span style={{ color: "#1B2A4A" }}>Total dépenses</span>
              <span style={{ color: "#C8321F" }}>{totalDepenses.toLocaleString("fr-FR")} TND</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Transactions table */}
      <Card className="overflow-hidden">
        <div className="px-5 py-4 flex flex-wrap items-center gap-3 border-b" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
          <h3 className="font-semibold text-sm flex-1" style={{ color: "#1B2A4A" }}>Transactions</h3>
          <div className="flex items-center gap-2 flex-wrap">
            {["Tous", "Recettes", "Dépenses"].map(f => (
              <button key={f} onClick={() => setTypeFilter(f)} className="px-3 py-1.5 text-xs font-medium rounded-lg transition-colors"
                style={{ background: typeFilter === f ? "#1B2A4A" : "#EDF0F5", color: typeFilter === f ? "white" : "#56637F" }}>{f}</button>
            ))}
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-3 py-1.5 text-xs rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>
              {["Tous", "Payé", "En attente", "Annulé"].map(s => <option key={s}>{s}</option>)}
            </select>
            <ExportButtons disabled={!filtered.length} excel={() => downloadCsv("finances", ["Type", "Catégorie", "Libellé", "Montant (TND)", "Date", "Statut"], filtered.map(t => [t.type, t.category, t.label, t.amount, t.date, t.status]))} pdf={() => {
              const sum = (type: string) => filtered.filter(t => t.type === type && t.status === "Payé").reduce((n, t) => n + Number(t.amount), 0);
              return {
                name: "finances", title: "Finances",
                totals: [["Revenus encaissés", `${sum("recette").toLocaleString("fr-FR")} TND`], ["Dépenses payées", `${sum("depense").toLocaleString("fr-FR")} TND`], ["Bénéfice net", `${(sum("recette") - sum("depense")).toLocaleString("fr-FR")} TND`]],
                tables: [{ columns: [{ label: "Date", width: 15 }, { label: "Type", width: 12 }, { label: "Catégorie", width: 16 }, { label: "Libellé", width: 28 }, { label: "Montant (TND)", width: 16, end: true }, { label: "Statut", width: 13 }],
                  rows: filtered.map(t => [tr(t.date), tr(t.type === "recette" ? "Recette" : "Dépense"), tr(t.category), t.label, (t.type === "recette" ? 1 : -1) * Number(t.amount), tr(t.status)]) }],
              };
            }} />
            <button onClick={() => setShowAddTx(true)} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-white" style={{ background: "#F5A623", color: "#1B2A4A" }}>
              <Plus size={12} /> Ajouter
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm stack">
            <thead>
              <tr style={{ background: "#F8F9FB" }}>
                {["#", "Type", "Catégorie", "Libellé", "Montant", "Date", "Statut", "Actions"].map(h => (
                  <th key={h} className="px-4 py-3 text-start text-xs font-semibold whitespace-nowrap" style={{ color: "#56637F" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-sm" style={{ color: "#56637F" }}>Aucune transaction.</td></tr>
              ) : filtered.map(tx => (
                <tr key={tx.id} className="border-t hover:bg-gray-50 transition-colors" style={{ borderColor: "rgba(27,42,74,0.06)" }}>
                  <td data-label="Référence" className="px-4 py-3 text-xs font-mono font-medium" style={{ color: "#56637F" }}>{tx.id}</td>
                  <td data-label="Type" className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {tx.type === "recette"
                        ? <ArrowUpRight size={13} style={{ color: "#2E8B57" }} />
                        : <ArrowDownLeft size={13} style={{ color: "#C8321F" }} />}
                      <span className="text-xs font-medium" style={{ color: tx.type === "recette" ? "#1F6B40" : "#B3261A" }}>
                        {tx.type === "recette" ? "Recette" : "Dépense"}
                      </span>
                    </div>
                  </td>
                  <td data-label="Catégorie" className="px-4 py-3">
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ background: `${catColors[tx.category] || "#56637F"}18`, color: catColors[tx.category] || "#56637F" }}>{tx.category}</span>
                  </td>
                  <td data-label="Libellé" className="px-4 py-3 text-xs max-w-xs" style={{ color: "#1B2A4A" }}>
                    <div className="truncate">{tx.label}</div>
                    {tx.ref && <div className="text-xs font-mono mt-0.5" style={{ color: "#69758F" }}>{tx.ref}</div>}
                  </td>
                  <td data-label="Montant" className="px-4 py-3 text-xs font-mono font-bold whitespace-nowrap" style={{ color: tx.type === "recette" ? "#1F6B40" : "#B3261A" }}>
                    {tx.type === "recette" ? "+" : "-"}{Number(tx.amount).toLocaleString("fr-FR")} TND
                  </td>
                  <td data-label="Date" className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: "#56637F" }}>{tx.date}</td>
                  <td data-label="Statut" className="px-4 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${tx.status === "Payé" ? "bg-green-50 text-green-700 border border-green-200" : tx.status === "En attente" ? "bg-amber-50 text-amber-700 border border-amber-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
                      {tx.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      {tx.status === "En attente" && (
                        <button onClick={() => markPaid(tx.id)} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-green-50" title="Marquer payé"><Check size={13} style={{ color: "#2E8B57" }} /></button>
                      )}
                      <button onClick={() => setConfirmDelete(tx.id)} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50" title="Supprimer"><Trash2 size={13} style={{ color: "#C8321F" }} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t flex items-center justify-between" style={{ borderColor: "rgba(27,42,74,0.08)", background: "#FAFBFC" }}>
          <div className="flex gap-6">
            <div className="text-xs"><span style={{ color: "#56637F" }}>Total recettes filtrées: </span><span className="font-bold font-mono" style={{ color: "#1F6B40" }}>+{filtered.filter(t => t.type === "recette").reduce((s, t) => s + Number(t.amount), 0).toLocaleString("fr-FR")} TND</span></div>
            <div className="text-xs"><span style={{ color: "#56637F" }}>Total dépenses filtrées: </span><span className="font-bold font-mono" style={{ color: "#B3261A" }}>-{filtered.filter(t => t.type === "depense").reduce((s, t) => s + Number(t.amount), 0).toLocaleString("fr-FR")} TND</span></div>
          </div>
          <span className="text-xs" style={{ color: "#56637F" }}>{filtered.length} transaction{filtered.length > 1 ? "s" : ""}</span>
        </div>
      </Card>

      {/* Delete confirm */}
      {confirmDelete && (
        <ConfirmDialog
          message="Supprimer cette transaction définitivement ?"
          onConfirm={() => deleteTx(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {/* Add transaction modal */}
      {showAddTx && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowAddTx(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-md shadow-2xl">
            <div className="px-6 py-5 border-b flex items-center justify-between" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <h2 className="font-bold text-base" style={{ color: "#1B2A4A" }}>Nouvelle Transaction</h2>
              <button onClick={() => setShowAddTx(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={16} style={{ color: "#56637F" }} /></button>
            </div>
            <div className="p-6 space-y-4">
              {/* Type toggle */}
              <div>
                <label className="block text-xs font-semibold mb-2" style={{ color: "#1B2A4A" }}>Type</label>
                <div className="flex gap-2">
                  <button onClick={() => setTxForm(f => ({ ...f, type: "recette" }))}
                    className="flex-1 py-2.5 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-all"
                    style={{ background: txForm.type === "recette" ? "rgba(46,139,87,0.1)" : "#EDF0F5", color: txForm.type === "recette" ? "#1F6B40" : "#56637F", border: txForm.type === "recette" ? "2px solid #2E8B57" : "2px solid transparent" }}>
                    <ArrowUpRight size={15} /> Recette
                  </button>
                  <button onClick={() => setTxForm(f => ({ ...f, type: "depense" }))}
                    className="flex-1 py-2.5 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-all"
                    style={{ background: txForm.type === "depense" ? "rgba(200,50,31,0.08)" : "#EDF0F5", color: txForm.type === "depense" ? "#B3261A" : "#56637F", border: txForm.type === "depense" ? "2px solid #C8321F" : "2px solid transparent" }}>
                    <ArrowDownLeft size={15} /> Dépense
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Catégorie</label>
                  <select value={txForm.category} onChange={e => setTxForm(f => ({ ...f, category: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>
                    {["Réservation", "Pack Gold", "Matériel", "Salaires", "Entretien", "Marketing", "Fournitures", "Autre"].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Statut</label>
                  <select value={txForm.status} onChange={e => setTxForm(f => ({ ...f, status: e.target.value as "Payé" | "En attente" | "Annulé" }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>
                    {["Payé", "En attente", "Annulé"].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Libellé <span style={{ color: "#C8321F" }}>*</span></label>
                <input value={txForm.label} onChange={e => setTxForm(f => ({ ...f, label: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Description de la transaction" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: "#1B2A4A" }}>Montant (TND) <span style={{ color: "#C8321F" }}>*</span></label>
                <div className="relative">
                  <input type="number" min={0} value={txForm.amount} onChange={e => setTxForm(f => ({ ...f, amount: e.target.value }))} className="w-full ps-3 pe-16 py-2.5 text-sm rounded-lg outline-none" placeholder="0.000" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A", }} />
                  <span className="absolute end-3 top-1/2 -translate-y-1/2 text-xs font-semibold" style={{ color: "#56637F" }}>TND</span>
                </div>
              </div>
              {isCredit(txForm) && (
                <label className="a-field">Date limite de paiement<input type="date" value={txForm.due} onChange={e => setTxForm(f => ({ ...f, due: e.target.value }))} /><span className="muted">Tant que ce crédit n'est pas payé, un rappel vous est envoyé par email.</span></label>
              )}
            </div>
            <div className="px-6 py-4 border-t flex gap-3 justify-end" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
              <button onClick={() => setShowAddTx(false)} className="px-5 py-2.5 text-sm font-medium rounded-lg" style={{ background: "#EDF0F5", color: "#1B2A4A" }}>Annuler</button>
              <button onClick={handleAddTx} className="px-5 py-2.5 text-sm font-bold rounded-lg text-white flex items-center gap-2" style={{ background: txForm.type === "recette" ? "#2E8B57" : "#C8321F" }}>
                <Plus size={14} /> Enregistrer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
