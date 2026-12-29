/** @jsxImportSource ./i18n */
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ExportButtons } from "./ExportButtons";
import { WEEK, YEAR, shortDay, shortMonth, tr } from "./i18n";
import { toast } from "./i18n/toast";
import type { PdfChart } from "./listPdf";
import { supabase } from "../../supabaseClient";
import VisitorStats, { Top } from "./VisitorStats";
import { Card, downloadCsv, isoDay, type Reservation, type ReservationStatus } from "./shared";

// Couleurs vérifiées pour les daltoniens : l'argent qui entre en bleu, celui qui sort en ambre foncé
const IN = "#3B5CA8", OUT = "#D98A00", LOSS = "#C8321F";
type Money = { type: string; category: string; amount: number; created_at: string };
const money = (n: number) => `${n.toLocaleString("fr-FR")} TND`;

/** Un graphique en barres ; plusieurs séries ont une légende. */
function Bars({ chart, unit = "", signed = false }: { chart: PdfChart; unit?: string; signed?: boolean }) {
  const data = chart.labels.map((label, i) => ({ label, ...Object.fromEntries(chart.series.map((s, n) => [`v${n}`, s.values[i]])) }));
  const empty = chart.series.every(s => s.values.every(v => !v));
  return (
    <Card className="p-5">
      <h3 className="font-semibold mb-3">{chart.title}</h3>
      {chart.series.length > 1 && <div className="legend">{chart.series.map(s => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}</div>}
      {empty ? <p className="empty">Pas encore de données pour cette année.</p> : (
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={data} barGap={2}>
            <CartesianGrid stroke="rgba(27,42,74,0.08)" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#56637F" }} axisLine={false} tickLine={false} minTickGap={4} />
            <YAxis allowDecimals={false} width={48} tick={{ fontSize: 12, fill: "#56637F" }} axisLine={false} tickLine={false} />
            <Tooltip cursor={{ fill: "rgba(27,42,74,0.05)" }} contentStyle={{ border: "1px solid rgba(27,42,74,0.14)", borderRadius: 4 }} itemStyle={{ color: "#1B2A4A" }} formatter={(v: number) => tr(`${v.toLocaleString("fr-FR")}${unit}`)} />
            {signed && <ReferenceLine y={0} stroke="#AEB7C8" />}
            {chart.series.map((s, n) => (
              <Bar key={s.name} dataKey={`v${n}`} name={tr(s.name)} fill={s.color} maxBarSize={34} radius={signed ? 0 : [4, 4, 0, 0]} isAnimationActive={false}>
                {signed && s.values.map((v, i) => <Cell key={i} fill={v < 0 ? LOSS : s.color} />)}
              </Bar>
            ))}
          </BarChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}
const Kpis = ({ items }: { items: [string, string | number][] }) => <dl className="kpis">{items.map(([label, v]) => <div key={label}><dt className="muted">{label}</dt><dd>{v}</dd></div>)}</dl>;

const TABS = ["Réservations", "Argent", "Visiteurs du site"] as const;

/** Statistiques calculées sur les vraies réservations et transactions. */
export default function StatsPage({ reservations }: { reservations: Reservation[] }) {
  const now = new Date().getFullYear();
  const [tab, setTab] = useState<typeof TABS[number]>("Réservations");
  const [year, setYear] = useState(now);
  const [moves, setMoves] = useState<Money[]>([]);

  useEffect(() => {
    supabase.from("transactions").select("type, category, amount, created_at").eq("status", "Payé")
      .then(({ data, error }) => {
        if (error) toast.error("Chargement impossible : " + error.message);
        setMoves((data ?? []).map((t: any) => ({ ...t, amount: Number(t.amount) || 0 })));
      });
  }, []);

  const got = (r: Reservation) => r.receivedAt ? isoDay(new Date(r.receivedAt)) : "";
  const years = [...new Set([now, ...reservations.flatMap(r => [got(r), r.day]).map(d => Number(d.slice(0, 4))), ...moves.map(m => new Date(m.created_at).getFullYear())])].filter(y => y > 2000).sort((a, b) => b - a);

  // Réservations reçues dans l'année
  const received = reservations.filter(r => got(r).startsWith(String(year)));
  const active = received.filter(r => r.status !== "Annulée");
  const count = (s: ReservationStatus) => received.filter(r => r.status === s).length;
  const month = (iso: string) => Number(iso.slice(5, 7)) - 1;
  const months = YEAR.map(shortMonth);
  const outings = reservations.filter(r => r.status === "Confirmée" && r.day.startsWith(String(year)));
  // Une réservation peut contenir plusieurs activités, séparées par des virgules
  const byName = new Map<string, { count: number; people: number }>();
  active.forEach(r => r.activity.split(", ").filter(Boolean).forEach(name => {
    const row = byName.get(name) ?? { count: 0, people: 0 };
    byName.set(name, { count: row.count + 1, people: row.people + r.persons });
  }));
  const rows = [...byName].sort((a, b) => b[1].count - a[1].count);
  const bookingKpis: [string, string | number][] = [
    ["Réservations reçues", received.length], ["Confirmées", count("Confirmée")], ["En attente", count("En attente")], ["Annulées", count("Annulée")],
    ["Personnes attendues", outings.reduce((n, r) => n + r.persons, 0)],
  ];
  const bookingCharts: PdfChart[] = [
    { title: "Réservations reçues par mois", labels: months, series: [{ name: "Réservations", color: OUT, values: YEAR.map(i => active.filter(r => month(got(r)) === i).length) }] },
    { title: "Personnes attendues par mois de sortie", labels: months, series: [{ name: "Personnes", color: IN, values: YEAR.map(i => outings.filter(r => month(r.day) === i).reduce((n, r) => n + r.persons, 0)) }] },
    { title: "Jours les plus demandés", labels: WEEK.map(shortDay), series: [{ name: "Réservations", color: OUT, values: WEEK.map(i => active.filter(r => r.day && (new Date(r.day + "T12:00:00").getDay() + 6) % 7 === i).length) }] },
  ];

  // Argent encaissé et dépensé dans l'année
  const own = moves.filter(m => new Date(m.created_at).getFullYear() === year);
  const sum = (type: string, i?: number) => own.filter(m => m.type === type && (i === undefined || new Date(m.created_at).getMonth() === i)).reduce((n, m) => n + m.amount, 0);
  const group = (type: string): [string, number][] => {
    const g = new Map<string, number>();
    own.filter(m => m.type === type).forEach(m => g.set(m.category, (g.get(m.category) ?? 0) + m.amount));
    return [...g].sort((a, b) => b[1] - a[1]);
  };
  const moneyKpis: [string, string | number][] = [["Revenus encaissés", money(sum("recette"))], ["Dépenses payées", money(sum("depense"))], ["Bénéfice net", money(sum("recette") - sum("depense"))]];
  const flows = YEAR.map(i => ({ in: sum("recette", i), out: sum("depense", i) }));
  const moneyCharts: PdfChart[] = [
    { title: "Revenus et dépenses par mois (TND)", labels: months, series: [{ name: "Revenus", color: IN, values: flows.map(f => f.in) }, { name: "Dépenses", color: OUT, values: flows.map(f => f.out) }] },
    { title: "Bénéfice par mois (TND)", labels: months, series: [{ name: "Bénéfice", color: IN, values: flows.map(f => f.in - f.out) }] },
  ];

  const exports = tab === "Argent"
    ? <ExportButtons disabled={!own.length} pdf={() => ({ name: `argent-${year}`, title: `Argent ${year}`, totals: moneyKpis, charts: moneyCharts,
        tables: [["Dépenses par catégorie", "depense"], ["Revenus par catégorie", "recette"]].map(([title, type]) => ({ title, columns: [{ label: "Catégorie", width: 3 }, { label: "Montant (TND)", width: 1, end: true }], rows: group(type).map(([c, n]) => [tr(c), n]) })).filter(t => t.rows.length) })}
        excel={() => downloadCsv(`argent-${year}`, ["Mois", "Revenus (TND)", "Dépenses (TND)", "Bénéfice (TND)"], flows.map((f, i) => [months[i], f.in, f.out, f.in - f.out]))} />
    : <ExportButtons disabled={!received.length} pdf={() => ({ name: `statistiques-${year}`, title: `Réservations ${year}`, totals: bookingKpis, charts: bookingCharts,
        tables: rows.length ? [{ title: "Détail par activité", columns: [{ label: "Activité", width: 4 }, { label: "Réservations", width: 1.3, end: true }, { label: "Personnes", width: 1.2, end: true }], rows: rows.map(([name, r]) => [name, r.count, r.people]) }] : [] })}
        excel={() => downloadCsv(`statistiques-${year}`, ["Activité", "Réservations", "Personnes"], rows.map(([name, r]) => [name, r.count, r.people]))} />;

  return (
    <div className="space-y-5">
      <div className="card">
        <div className="a-tabs" role="group" aria-label="Statistiques">{TABS.map(t => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}</div>
        {tab !== "Visiteurs du site" && (
          <div className="filters">
            <select value={year} onChange={e => setYear(Number(e.target.value))} aria-label="Année">{years.map(y => <option key={y}>{y}</option>)}</select>
            {exports}
          </div>
        )}
      </div>
      {tab === "Visiteurs du site" && <VisitorStats received={reservations.map(r => r.receivedAt)} />}
      {tab === "Réservations" && (
        <>
          <Kpis items={bookingKpis} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {bookingCharts.map(c => <Bars key={c.title} chart={c} />)}
            <Top title="Activités les plus demandées" rows={rows.map(([name, r]): [string, number] => [name, r.count])} />
          </div>
          <p className="muted">Les réservations annulées ne sont pas comptées dans les graphiques.</p>
        </>
      )}
      {tab === "Argent" && (
        <>
          <Kpis items={moneyKpis} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Bars chart={moneyCharts[0]} unit=" TND" />
            <Bars chart={moneyCharts[1]} unit=" TND" signed />
            <Top title="Dépenses par catégorie" rows={group("depense")} show={money} />
            <Top title="Revenus par catégorie" rows={group("recette")} show={money} />
          </div>
          <p className="muted">Seuls les montants marqués « Payé » dans Finances sont comptés, à la date où ils ont été ajoutés.</p>
        </>
      )}
    </div>
  );
}
