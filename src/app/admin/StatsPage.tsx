import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { supabase } from "../../supabaseClient";
import VisitorStats from "./VisitorStats";
import { Card, downloadCsv, type Reservation } from "./shared";

const MONTHS = ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"];
const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

/** Les dates de réservation arrivent au format JJ/MM/AAAA. */
function parseDate(value: string): Date | null {
  const [d, m, y] = value.split("/").map(Number);
  return y ? new Date(y, m - 1, d) : null;
}

function Chart({ title, data, name, color }: { title: string; data: { label: string; value: number }[]; name: string; color: string }) {
  return (
    <Card className="p-5">
      <h3 className="font-semibold text-sm mb-4" style={{ color: "#1B2A4A" }}>{title}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(27,42,74,0.06)" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#56637F" }} axisLine={false} tickLine={false} />
          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#56637F" }} axisLine={false} tickLine={false} />
          <Tooltip contentStyle={{ border: "1px solid rgba(27,42,74,0.1)", borderRadius: 8, fontSize: 12 }} />
          <Bar dataKey="value" name={name} fill={color} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}

/** Statistiques calculées sur les vraies réservations et transactions. */
export default function StatsPage({ reservations }: { reservations: Reservation[] }) {
  const [year, setYear] = useState(new Date().getFullYear());
  const [income, setIncome] = useState<{ amount: number; created_at: string }[]>([]);

  useEffect(() => {
    supabase.from("transactions").select("amount, created_at").eq("type", "recette").eq("status", "Payé")
      .then(({ data, error }) => {
        if (error) toast.error("Chargement impossible : " + error.message);
        setIncome(data ?? []);
      });
  }, []);

  const received = reservations.map(r => ({ ...r, at: parseDate(r.received) }));
  const years = Array.from(new Set([new Date().getFullYear(), ...received.flatMap(r => r.at ? [r.at.getFullYear()] : [])])).sort((a, b) => b - a);
  const active = received.filter(r => r.at?.getFullYear() === year && r.status !== "Annulée");

  const byMonth = MONTHS.map((label, i) => ({ label, value: active.filter(r => r.at!.getMonth() === i).length }));
  const incomeByMonth = MONTHS.map((label, i) => ({
    label,
    value: income.filter(t => { const d = new Date(t.created_at); return d.getFullYear() === year && d.getMonth() === i; })
      .reduce((sum, t) => sum + Number(t.amount), 0),
  }));
  const byDay = DAYS.map((label, i) => ({
    label,
    value: active.filter(r => { const d = parseDate(r.date); return d !== null && (d.getDay() + 6) % 7 === i; }).length,
  }));

  // Une réservation peut contenir plusieurs activités, séparées par des virgules
  const activities = new Map<string, { count: number; people: number }>();
  active.forEach(r => r.activity.split(", ").filter(Boolean).forEach(name => {
    const row = activities.get(name) ?? { count: 0, people: 0 };
    activities.set(name, { count: row.count + 1, people: row.people + r.persons });
  }));
  const rows = [...activities.entries()].sort((a, b) => b[1].count - a[1].count);

  return (
    <div className="space-y-5">
      <VisitorStats received={reservations.map(r => r.receivedAt)} />
      <h2 className="text-lg font-bold pt-4">Réservations et revenus</h2>
      <div className="flex items-center gap-3">
        <select value={year} onChange={e => setYear(Number(e.target.value))} aria-label="Année" className="px-3 py-2 text-sm rounded-lg outline-none bg-white" style={{ color: "#1B2A4A" }}>
          {years.map(y => <option key={y}>{y}</option>)}
        </select>
        <span className="text-xs" style={{ color: "#56637F" }}>Réservations annulées exclues</span>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Chart title="Réservations reçues par mois" data={byMonth} name="Réservations" color="#F5A623" />
        <Chart title="Revenus encaissés par mois (TND)" data={incomeByMonth} name="Revenus" color="#1B2A4A" />
      </div>
      <Chart title="Jours les plus demandés" data={byDay} name="Réservations" color="#F5A623" />
      <Card className="overflow-hidden">
        <div className="px-5 py-4 flex items-center justify-between border-b" style={{ borderColor: "rgba(27,42,74,0.08)" }}>
          <h3 className="font-semibold text-sm" style={{ color: "#1B2A4A" }}>Détail par activité</h3>
          <button onClick={() => downloadCsv(`statistiques-${year}`, ["Activité", "Réservations", "Personnes"], rows.map(([name, r]) => [name, r.count, r.people]))}
            disabled={rows.length === 0} className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border disabled:opacity-50" style={{ borderColor: "#F5A623", color: "#8F5400" }}><Download size={13} /> Exporter</button>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: "#F8F9FB", color: "#56637F" }}>
              <th className="px-4 py-3 text-left text-xs font-semibold">Activité</th>
              <th className="px-4 py-3 text-right text-xs font-semibold">Réservations</th>
              <th className="px-4 py-3 text-right text-xs font-semibold">Personnes</th>
            </tr>
          </thead>
          <tbody style={{ color: "#1B2A4A" }}>
            {rows.length === 0 && <tr><td colSpan={3} className="px-4 py-10 text-center text-sm">Aucune réservation en {year}.</td></tr>}
            {rows.map(([name, r]) => (
              <tr key={name} className="border-t" style={{ borderColor: "rgba(27,42,74,0.06)" }}>
                <td className="px-4 py-3 text-xs font-semibold">{name}</td>
                <td className="px-4 py-3 text-xs text-right tabular-nums">{r.count}</td>
                <td className="px-4 py-3 text-xs text-right tabular-nums">{r.people}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
