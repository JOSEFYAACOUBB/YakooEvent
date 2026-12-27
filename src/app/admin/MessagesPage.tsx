/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { Check, Mail, Trash2 } from "lucide-react";
import { toast } from "./i18n/toast";
import { supabase } from "../../supabaseClient";
import { Card, ConfirmDialog } from "./shared";

interface Message {
  id: string; full_name: string; email: string; message: string;
  status: "unread" | "read" | "replied"; created_at: string;
}

/** Messages envoyés depuis le formulaire de contact du site. */
export default function MessagesPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    supabase.from("contacts").select("id, full_name, email, message, status, created_at")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) toast.error("Chargement impossible : " + error.message);
        setMessages(data ?? []);
        setLoading(false);
      });
  }, []);

  const setStatus = async (id: string, status: Message["status"]) => {
    const { error } = await supabase.from("contacts").update({ status }).eq("id", id);
    if (error) { toast.error("Erreur : " + error.message); return; }
    setMessages(prev => prev.map(m => m.id === id ? { ...m, status } : m));
  };

  const remove = async (id: string) => {
    setConfirmDelete(null);
    const { error } = await supabase.from("contacts").delete().eq("id", id);
    if (error) { toast.error("Erreur : " + error.message); return; }
    setMessages(prev => prev.filter(m => m.id !== id));
    toast.success("Message supprimé.");
  };

  if (loading) return <div className="text-center py-10 text-sm" style={{ color: "#56637F" }}>Chargement...</div>;

  const unread = messages.filter(m => m.status === "unread").length;
  return (
    <div className="space-y-4">
      <p className="text-sm" style={{ color: "#56637F" }}>{messages.length} message(s), dont {unread} non lu(s)</p>
      {messages.length === 0 && <Card className="p-10 text-center text-sm">Les messages du formulaire de contact arriveront ici.</Card>}
      {messages.map(m => (
        <Card key={m.id} className="p-5">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "#1B2A4A" }}>
                {m.status === "unread" && <span className="w-2 h-2 rounded-full" style={{ background: "#F5A623" }} title="Non lu" />}
                <span translate="no">{m.full_name}</span>
              </div>
              <div className="text-xs mt-0.5" style={{ color: "#56637F" }}>{m.email} · {new Date(m.created_at).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}{m.status === "replied" && " · Répondu"}</div>
            </div>
            <div className="flex items-center gap-2">
              {m.status === "unread" && (
                <button onClick={() => setStatus(m.id, "read")} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg" style={{ background: "#EDF0F5", color: "#1B2A4A" }}><Check size={13} /> Marquer lu</button>
              )}
              <a href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Votre message à Yakoo Events")}`} onClick={() => { if (m.status !== "replied") setStatus(m.id, "replied"); }}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-white" style={{ background: "#1B2A4A" }}><Mail size={13} /> Répondre</a>
              <button onClick={() => setConfirmDelete(m.id)} aria-label="Supprimer" className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50"><Trash2 size={13} style={{ color: "#C8321F" }} /></button>
            </div>
          </div>
          <p translate="no" className="text-sm whitespace-pre-wrap break-words" style={{ color: "#1B2A4A" }}>{m.message}</p>
        </Card>
      ))}
      {confirmDelete && <ConfirmDialog message="Ce message sera supprimé définitivement." onConfirm={() => remove(confirmDelete)} onCancel={() => setConfirmDelete(null)} />}
    </div>
  );
}
