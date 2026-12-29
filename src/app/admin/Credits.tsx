/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { Check, Plus } from "lucide-react";
import { supabase } from "../../supabaseClient";
import { Card, frDay, isoDay } from "./shared";

export type Credit = { id: string; label: string; amount: number; due_date?: string | null };
/** Un crédit : une dépense enregistrée, pas encore payée. */
export const isCredit = (t: { type: string; status: string }) => t.type === "depense" && t.status === "En attente";

const DAY = 864e5;
/** Jours restants ; négatif si la date est passée, null sans date limite. */
const daysLeft = (due?: string | null) => due ? Math.round((Date.parse(due) - Date.parse(isoDay(new Date()))) / DAY) : null;
const total = (credits: Credit[]) => `${credits.reduce((n, c) => n + Number(c.amount), 0).toLocaleString("fr-FR")} TND`;
const byDue = (a: Credit, b: Credit) => (a.due_date || "9999").localeCompare(b.due_date || "9999");

function When({ due }: { due?: string | null }) {
  const left = daysLeft(due);
  if (left === null) return <span className="muted">Sans date limite</span>;
  const text = left < -1 ? `En retard de ${-left} jours` : left === -1 ? "En retard d'un jour" : left === 0 ? "À payer aujourd'hui" : left === 1 ? "À payer demain" : `Dans ${left} jours`;
  return <span className={left <= 3 ? "late" : "muted"}>{text}</span>;
}

/** Liste des crédits, dans Finances. */
export function CreditList({ credits, onAdd, onPaid, onDue }: { credits: Credit[]; onAdd: () => void; onPaid: (id: string) => void; onDue: (id: string, due: string) => void }) {
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold flex-1">Crédits à payer</h2>
        {credits.length > 0 && <strong className="text-lg" dir="ltr">{total(credits)}</strong>}
        <button className="a-btn a-btn-amber" onClick={onAdd}><Plus size={17} /> Ajouter un crédit</button>
      </div>
      {credits.length === 0 ? <p className="mt-3">Aucun crédit en cours.</p> : (
        <ul className="credits">
          {[...credits].sort(byDue).map(c => (
            <li key={c.id}>
              <div className="credit-what"><b translate="no" dir="auto">{c.label}</b><When due={c.due_date} /></div>
              <strong dir="ltr">{`${Number(c.amount).toLocaleString("fr-FR")} TND`}</strong>
              <label className="a-field"><span className="sr-only">Date limite</span><input key={c.due_date ?? ""} type="date" defaultValue={c.due_date ?? ""} onBlur={e => { if (e.target.value !== (c.due_date ?? "")) onDue(c.id, e.target.value); }} /></label>
              <button className="a-btn a-btn-line" onClick={() => onPaid(c.id)}><Check size={16} /> C'est payé</button>
            </li>
          ))}
        </ul>
      )}
      <p className="muted mt-3">Vous recevez un email de rappel chaque semaine, puis chaque jour à partir de 3 jours avant la date limite, jusqu'au paiement.</p>
    </Card>
  );
}

/** Rappel sur le tableau de bord, tant qu'un crédit n'est pas payé. */
export function CreditNotice({ onOpen }: { onOpen: () => void }) {
  const [credits, setCredits] = useState<Credit[]>([]);
  useEffect(() => { supabase.from("transactions").select("*").eq("type", "depense").eq("status", "En attente").then(({ data }) => setCredits(((data ?? []) as any[]).filter(isCredit))); }, []);
  if (!credits.length) return null;
  const first = [...credits].sort(byDue)[0];
  return (
    <div className="credit-notice">
      <div><b>{credits.length > 1 ? `${credits.length} crédits à payer` : "1 crédit à payer"}</b> <strong dir="ltr">{total(credits)}</strong>{first.due_date && <div><span translate="no">{first.label}</span> <span dir="ltr">{frDay(first.due_date)}</span> <When due={first.due_date} /></div>}</div>
      <button className="a-btn a-btn-line" onClick={onOpen}>Voir mes crédits</button>
    </div>
  );
}
