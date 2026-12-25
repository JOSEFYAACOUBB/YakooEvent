import { useEffect, useState } from "react";
import { Plus, Search, Send, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "../../supabaseClient";
import { Card, avatarColor, priorityColors, useLang } from "./shared";

type TicketStatus = "Ouvert" | "En cours" | "Résolu" | "Fermé";

type TicketPriority = "Haute" | "Moyenne" | "Basse";

interface SupportTicket { id: string; subject: string; client: string; email: string; category: string; priority: TicketPriority; status: TicketStatus; created: string; updated: string; description: string; assignedTo?: string; messages: { from: string; text: string; time: string; isAdmin: boolean }[]; }

const ticketStatusColors: Record<TicketStatus, string> = { "Ouvert": "bg-red-50 text-red-700 border-red-200", "En cours": "bg-blue-50 text-blue-700 border-blue-200", "Résolu": "bg-green-50 text-green-700 border-green-200", "Fermé": "bg-gray-100 text-gray-500 border-gray-200" };

export default function TicketsPage() {
  const { lang } = useLang();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<SupportTicket | null>(null);
  const [statusFilter, setStatusFilter] = useState("Tous");
  const [priorityFilter, setPriorityFilter] = useState("Tous");
  const [search, setSearch] = useState("");
  const [reply, setReply] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newTicket, setNewTicket] = useState({ subject: "", client: "", email: "", category: "Réservation", priority: "Moyenne" as TicketPriority, description: "" });

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const { data, error } = await supabase.from('support_tickets').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      if (data && data.length > 0) {
        const formatted = data.map((t: any) => ({
          id: t.id,
          subject: t.subject,
          client: t.client,
          email: t.email,
          category: t.category || "Information",
          priority: t.priority as TicketPriority,
          status: t.status as TicketStatus,
          created: new Date(t.created_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }),
          updated: new Date(t.updated_at).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }),
          description: t.description || "",
          assignedTo: t.assigned_to || "",
          messages: Array.isArray(t.messages) ? t.messages : []
        }));
        setTickets(formatted);
        
        // Keep selected reference in sync
        if (selected) {
          const fresh = formatted.find(x => x.id === selected.id);
          if (fresh) setSelected(fresh);
        }
      } else {
        setTickets([]);
      }
    } catch (e: any) {
      toast.error("Chargement impossible : " + e.message);
    } finally {
      setLoading(false);
    }
  };

  const filtered = tickets.filter(t => {
    const q = search.toLowerCase();
    const matchSearch = t.subject.toLowerCase().includes(q) || t.client.toLowerCase().includes(q) || t.id.toLowerCase().includes(q);
    const matchStatus = statusFilter === "Tous" || t.status === statusFilter;
    const matchPriority = priorityFilter === "Tous" || t.priority === priorityFilter;
    return matchSearch && matchStatus && matchPriority;
  });

  const updateStatus = async (id: string, status: TicketStatus) => {
    try {
      const { error } = await supabase.from('support_tickets').update({ status }).eq('id', id);
      if (error) throw error;
      toast.success(`Ticket ${id} — statut : ${status}`);
      fetchTickets();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const sendReply = async () => {
    if (!reply.trim() || !selected) return;
    const msg = { from: "Admin Yakoo", text: reply, time: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }), isAdmin: true };
    const updatedMessages = [...selected.messages, msg];
    try {
      const { error } = await supabase.from('support_tickets').update({ messages: updatedMessages }).eq('id', selected.id);
      if (error) throw error;
      setReply("");
      toast.success("Réponse envoyée !");
      fetchTickets();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const createTicket = async () => {
    if (!newTicket.subject || !newTicket.client) { toast.error("Sujet et client requis."); return; }
    try {
      const nextId = `TKT-${String(tickets.length + 1).padStart(3, "0")}`;
      const payload = {
        id: nextId,
        subject: newTicket.subject,
        client: newTicket.client,
        email: newTicket.email,
        category: newTicket.category,
        priority: newTicket.priority,
        description: newTicket.description,
        status: "Ouvert",
        messages: []
      };
      const { error } = await supabase.from('support_tickets').insert([payload]);
      if (error) throw error;
      setShowAdd(false);
      toast.success(`Ticket ${nextId} créé !`);
      fetchTickets();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const counts: Record<TicketStatus | "Tous", number> = { "Tous": tickets.length, "Ouvert": tickets.filter(t => t.status === "Ouvert").length, "En cours": tickets.filter(t => t.status === "En cours").length, "Résolu": tickets.filter(t => t.status === "Résolu").length, "Fermé": tickets.filter(t => t.status === "Fermé").length };
  return (
    <div className="space-y-4" style={{ direction: lang === "ar" ? "rtl" : "ltr" }}>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {(["Tous", "Ouvert", "En cours", "Résolu", "Fermé"] as const).map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className="rounded-[10px] px-4 py-3 flex items-center gap-3 text-left transition-all"
            style={{ background: "white", boxShadow: statusFilter === s ? "0 0 0 2px #1B2A4A" : "0 2px 12px rgba(0,0,0,0.08)" }}>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-base" style={{ background: s === "Ouvert" ? "#FEE2E2" : s === "En cours" ? "#DBEAFE" : s === "Résolu" ? "#DCFCE7" : s === "Fermé" ? "#F3F4F6" : "#E8EBF0", color: s === "Ouvert" ? "#B3261A" : s === "En cours" ? "#3B4C74" : s === "Résolu" ? "#1F6B40" : s === "Fermé" ? "#6B7280" : "#1B2A4A" }}>{counts[s]}</div>
            <span className="text-xs font-medium" style={{ color: "#56637F" }}>{s}</span>
          </button>
        ))}
      </div>
      <div className="flex gap-4">
        <div className="flex-1 min-w-0 space-y-3">
          <Card className="p-4">
            <div className="flex flex-wrap gap-3 items-center">
              <div className="relative flex-1 min-w-48">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "#56637F" }} />
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un ticket..." className="w-full pl-9 pr-4 py-2 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
              </div>
              <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} className="px-3 py-2 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>
                {["Tous", "Haute", "Moyenne", "Basse"].map(p => <option key={p}>{p}</option>)}
              </select>
              <button onClick={() => setShowAdd(true)} className="flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-lg text-white" style={{ background: "#1B2A4A" }}>
                <Plus size={14} /> Nouveau ticket
              </button>
            </div>
          </Card>
          <Card className="overflow-hidden">
            <table className="w-full text-sm">
              <thead><tr style={{ background: "#F8F9FB" }}>{["#", "Sujet", "Client", "Catégorie", "Priorité", "Statut", "Mis à jour", "Actions"].map(h => <th key={h} className="px-4 py-3 text-left text-xs font-semibold whitespace-nowrap" style={{ color: "#56637F" }}>{h}</th>)}</tr></thead>
              <tbody>
                {filtered.length === 0 ? <tr><td colSpan={8} className="px-4 py-12 text-center text-sm" style={{ color: "#56637F" }}>Aucun ticket trouvé.</td></tr>
                  : filtered.map(t => (
                    <tr key={t.id} onClick={() => setSelected(t)} className="border-t hover:bg-gray-50 transition-colors cursor-pointer" style={{ borderColor: "rgba(27,42,74,0.06)", background: selected?.id === t.id ? "rgba(245,166,35,0.03)" : undefined }}>
                      <td className="px-4 py-3 text-xs font-mono font-bold" style={{ color: "#56637F" }}>{t.id}</td>
                      <td className="px-4 py-3 text-xs font-semibold max-w-xs truncate" style={{ color: "#1B2A4A" }}>{t.subject}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2"><div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{ background: avatarColor(t.client) }}>{t.client[0]}</div><span className="text-xs whitespace-nowrap" style={{ color: "#1B2A4A" }}>{t.client}</span></div>
                      </td>
                      <td className="px-4 py-3 text-xs" style={{ color: "#56637F" }}>{t.category}</td>
                      <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ background: priorityColors[t.priority].bg, color: priorityColors[t.priority].text }}>{t.priority}</span></td>
                      <td className="px-4 py-3"><span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${ticketStatusColors[t.status]}`}>{t.status}</span></td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap" style={{ color: "#69758F" }}>{t.updated}</td>
                      <td className="px-4 py-3">
                        <select value={t.status} onChange={e => { e.stopPropagation(); updateStatus(t.id, e.target.value as TicketStatus); }} onClick={e => e.stopPropagation()} className="text-xs px-2 py-1 rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>
                          {(["Ouvert", "En cours", "Résolu", "Fermé"] as TicketStatus[]).map(s => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </Card>
        </div>
        {selected && (
          <div className="w-80 flex-shrink-0">
            <Card className="overflow-hidden sticky top-20">
              <div className="px-4 py-3 flex items-center justify-between border-b" style={{ background: "linear-gradient(135deg,#1B2A4A,#1B2A4A)", borderColor: "rgba(255,255,255,0.1)" }}>
                <div>
                  <div className="text-xs font-mono text-white font-bold">{selected.id}</div>
                  <div className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.6)" }}>{selected.created}</div>
                </div>
                <button onClick={() => setSelected(null)} className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: "rgba(255,255,255,0.1)" }}><X size={13} style={{ color: "white" }} /></button>
              </div>
              <div className="overflow-y-auto" style={{ maxHeight: "calc(100vh - 240px)" }}>
                <div className="p-4 border-b" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
                  <div className="font-semibold text-sm mb-2" style={{ color: "#1B2A4A" }}>{selected.subject}</div>
                  <div className="flex gap-2 flex-wrap mb-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${ticketStatusColors[selected.status]}`}>{selected.status}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium" style={{ background: priorityColors[selected.priority].bg, color: priorityColors[selected.priority].text }}>{selected.priority}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs" style={{ background: "#EDF0F5", color: "#56637F" }}>{selected.category}</span>
                  </div>
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-7 h-7 rounded-full flex items-center justify-center font-bold text-white text-xs" style={{ background: avatarColor(selected.client) }}>{selected.client[0]}</div>
                    <div><div className="text-xs font-semibold" style={{ color: "#1B2A4A" }}>{selected.client}</div><div className="text-xs" style={{ color: "#56637F" }}>{selected.email}</div></div>
                  </div>
                  <p className="text-xs leading-relaxed p-3 rounded-xl" style={{ background: "#F8F9FB", color: "#56637F" }}>{selected.description}</p>
                </div>
                <div className="p-4">
                  <div className="text-xs font-bold uppercase tracking-wide mb-3" style={{ color: "#56637F" }}>Conversation ({selected.messages.length})</div>
                  {selected.messages.length === 0 && <p className="text-xs text-center py-4" style={{ color: "#69758F" }}>Aucun message</p>}
                  <div className="space-y-2 mb-3">
                    {selected.messages.map((m, i) => (
                      <div key={i} className={`flex ${m.isAdmin ? "justify-end" : "justify-start"}`}>
                        <div className="max-w-[85%] px-3 py-2 rounded-xl text-xs" style={{ background: m.isAdmin ? "#1B2A4A" : "#EDF0F5", color: m.isAdmin ? "white" : "#1B2A4A" }}>
                          <div className="font-semibold mb-0.5" style={{ fontSize: 10 }}>{m.from}</div>
                          <div>{m.text}</div>
                          <div className="text-xs mt-1 opacity-60">{m.time}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input value={reply} onChange={e => setReply(e.target.value)} onKeyDown={e => e.key === "Enter" && sendReply()} placeholder="Répondre..." className="flex-1 px-3 py-2 text-xs rounded-xl outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                    <button onClick={sendReply} className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: "#1B2A4A" }}><Send size={13} style={{ color: "white" }} /></button>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}
      </div>
      {showAdd && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowAdd(false)} />
          <div className="relative bg-white rounded-2xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center justify-between mb-5"><h2 className="font-bold" style={{ color: "#1B2A4A" }}>Nouveau ticket</h2><button onClick={() => setShowAdd(false)} className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100"><X size={15} style={{ color: "#56637F" }} /></button></div>
            <div className="space-y-3">
              <input value={newTicket.subject} onChange={e => setNewTicket(f => ({ ...f, subject: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Sujet du ticket *" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
              <div className="grid grid-cols-2 gap-3">
                <input value={newTicket.client} onChange={e => setNewTicket(f => ({ ...f, client: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Nom client *" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                <input value={newTicket.email} onChange={e => setNewTicket(f => ({ ...f, email: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" placeholder="Email" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
                <select value={newTicket.category} onChange={e => setNewTicket(f => ({ ...f, category: e.target.value }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>{["Réservation", "Paiement", "Technique", "Information", "Autre"].map(c => <option key={c}>{c}</option>)}</select>
                <select value={newTicket.priority} onChange={e => setNewTicket(f => ({ ...f, priority: e.target.value as TicketPriority }))} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none" style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }}>{["Haute", "Moyenne", "Basse"].map(p => <option key={p}>{p}</option>)}</select>
              </div>
              <textarea value={newTicket.description} onChange={e => setNewTicket(f => ({ ...f, description: e.target.value }))} rows={3} className="w-full px-3 py-2.5 text-sm rounded-lg outline-none resize-none" placeholder="Description du problème..." style={{ background: "#EDF0F5", border: "none", color: "#1B2A4A" }} />
            </div>
            <div className="flex gap-3 mt-5"><button onClick={() => setShowAdd(false)} className="flex-1 py-2.5 text-sm font-medium rounded-lg" style={{ background: "#EDF0F5", color: "#1B2A4A" }}>Annuler</button><button onClick={createTicket} className="flex-1 py-2.5 text-sm font-bold rounded-lg text-white" style={{ background: "#1B2A4A" }}>Créer</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
