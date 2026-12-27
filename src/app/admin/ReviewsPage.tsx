/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { Eye, Star, Trash2, X } from "lucide-react";
import { toast } from "./i18n/toast";
import { supabase } from "../../supabaseClient";
import { Card, ConfirmDialog, avatarColor, initials } from "./shared";

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [viewItem, setViewItem] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    const { data, error } = await supabase.from('reviews').select('*').order('created_at', { ascending: false });
    if (error) toast.error("Chargement impossible : " + error.message);
    setReviews(data ?? []);
    setLoading(false);
  };

  const published = reviews.filter(r => r.status === "Publié").length;
  const pending = reviews.filter(r => r.status === "En attente").length;
  const online = reviews.filter(r => r.status === "Publié");
  const avg = online.length ? (online.reduce((s, r) => s + r.rating, 0) / online.length).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) : "-";
  const day = (r: any) => r.created_at ? new Date(r.created_at).toLocaleDateString("fr-FR") : r.date;

  const setStatus = async (id: string, status: "Publié" | "En attente") => {
    const { error } = await supabase.from('reviews').update({ status }).eq('id', id);
    if (!error) {
      setReviews(prev => prev.map(r => r.id === id ? { ...r, status } : r));
      toast.success(status === "Publié" ? "Avis publié sur le site" : "Avis retiré du site");
    } else {
      toast.error("Erreur: " + error.message);
    }
  };

  const deleteReview = async (id: string) => {
    const { error } = await supabase.from('reviews').delete().eq('id', id);
    if (!error) {
      setReviews(prev => prev.filter(r => r.id !== id));
      setConfirmDelete(null);
      toast.success("Avis supprimé.");
    } else {
      toast.error("Erreur: " + error.message);
    }
  };

  if (loading) return <div className="text-center py-10">Chargement...</div>;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Note moyenne sur 5", val: avg, color: "#8F5400" },
          { label: "Total avis", val: String(reviews.length), color: "#1B2A4A" },
          { label: "En attente", val: String(pending), color: "#8F5400" },
          { label: "Publiés", val: String(published), color: "#1F6B40" },
        ].map(s => (
          <Card key={s.label} className="px-5 py-4">
            <div className="text-xl font-bold mb-1" style={{ color: s.color }}>{s.val}</div>
            <div className="text-xs font-medium" style={{ color: "#56637F" }}>{s.label}</div>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm stack">
            <thead>
              <tr style={{ background: "#F8F9FB" }}>
                {["Client", "Activité", "Avis", "Note", "Statut", "Date", "Actions"].map(h => (
                  <th key={h} className="px-4 py-3 text-start text-xs font-semibold" style={{ color: "#56637F" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reviews.length === 0 && <tr><td colSpan={7} className="empty">Les avis laissés sur le site arriveront ici.</td></tr>}
              {[...reviews].sort((a, b) => Number(b.status === "En attente") - Number(a.status === "En attente")).map(r => (
                <tr key={r.id} className="border-t hover:bg-gray-50 transition-colors" style={{ borderColor: "rgba(27,42,74,0.06)" }}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold text-white flex-shrink-0" style={{ background: avatarColor(r.name) }}>{initials(r.name)}</div>
                      <span translate="no" className="text-xs font-medium whitespace-nowrap" style={{ color: "#1B2A4A" }}>{r.name}</span>
                    </div>
                  </td>
                  <td data-label="Activité" className="px-4 py-3 text-xs" style={{ color: "#56637F" }}>{r.job}</td>
                  <td data-label="Avis" className="px-4 py-3 text-xs max-w-xs truncate" style={{ color: "#56637F" }}><span translate="no">{r.review}</span></td>
                  <td data-label="Note" className="px-4 py-3"><div className="flex gap-0.5">{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={12} fill={i < r.rating ? "#F5A623" : "#E8EBF0"} color={i < r.rating ? "#F5A623" : "#E8EBF0"} />)}</div></td>
                  <td data-label="Statut" className="px-4 py-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${r.status === "Publié" ? "bg-green-50 text-green-700 border border-green-200" : "bg-amber-50 text-amber-700 border border-amber-200"}`}>{r.status}</span>
                  </td>
                  <td data-label="Reçu le" className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: "#56637F" }}>{day(r)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button onClick={() => setStatus(r.id, r.status === "Publié" ? "En attente" : "Publié")} className={`a-btn btn-sm ${r.status === "Publié" ? "a-btn-line" : "a-btn-amber"}`}>{r.status === "Publié" ? "Retirer" : "Publier"}</button>
                      <button onClick={() => setViewItem(r)} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-blue-50" title="Voir"><Eye size={13} style={{ color: "#3B4C74" }} /></button>
                      <button onClick={() => setConfirmDelete(r.id)} className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50" title="Supprimer"><Trash2 size={13} style={{ color: "#C8321F" }} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {confirmDelete !== null && (
        <ConfirmDialog
          message="Supprimer cet avis client définitivement ?"
          onConfirm={() => deleteReview(confirmDelete)}
          onCancel={() => setConfirmDelete(null)}
        />
      )}

      {viewItem && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setViewItem(null)} />
          <div className="relative bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-base" style={{ color: "#1B2A4A" }}>Avis client</h2>
              <button onClick={() => setViewItem(null)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={15} style={{ color: "#56637F" }} /></button>
            </div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-white" style={{ background: avatarColor(viewItem.name) }}>{initials(viewItem.name)}</div>
              <div>
                <div className="font-semibold" style={{ color: "#1B2A4A" }}>{viewItem.name}</div>
                <div className="text-sm" style={{ color: "#56637F" }}>{viewItem.job}</div>
                <div className="flex gap-0.5 mt-1">{Array.from({ length: 5 }).map((_, i) => <Star key={i} size={13} fill={i < viewItem.rating ? "#F5A623" : "#E8EBF0"} color={i < viewItem.rating ? "#F5A623" : "#E8EBF0"} />)}</div>
              </div>
            </div>
            <p className="text-sm leading-relaxed mb-4" style={{ color: "#1B2A4A" }}>{viewItem.review}</p>
            <div className="flex items-center justify-between text-xs" style={{ color: "#56637F" }}>
              <span>{day(viewItem)}</span>
              <span className={`px-2.5 py-1 rounded-full font-medium ${viewItem.status === "Publié" ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>{viewItem.status}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
