/** @jsxImportSource ./i18n */
import { tr } from "./i18n";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "../../supabaseClient";
import { Card, isoDay } from "./shared";

type Row = { day: string; kind: string; label: string; total: number };
const LANG: Record<string, string> = { fr: "Français", en: "Anglais", ar: "Arabe" };

/** Classement : le plus grand en premier. */
export function Top({ title, rows, empty = "Rien pour le moment.", show = String }: { title: string; rows: [string, number][]; empty?: string; show?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return (
    <Card className="p-5">
      <h3 className="font-semibold mb-4">{title}</h3>
      {rows.length === 0 && <p className="muted">{empty}</p>}
      <ul className="space-y-3">
        {rows.slice(0, 8).map(([label, n]) => (
          <li key={label}>
            <div className="flex justify-between gap-3"><span>{label}</span><strong className="tabular-nums whitespace-nowrap">{show(n)}</strong></div>
            <div style={{ height: 6, marginTop: 4, borderRadius: 3, background: "#EDF0F5" }}><div style={{ height: 6, borderRadius: 3, width: `${(n / max) * 100}%`, background: "#F5A623" }} /></div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** Totaux de visites par jour, sans aucune donnée personnelle. */
export default function VisitorStats({ received }: { received: (string | undefined)[] }) {
  const [days, setDays] = useState(30);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const list = Array.from({ length: days }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - days + 1 + i); return isoDay(d); });

  useEffect(() => {
    let live = true;
    (async () => {
      const all: Row[] = [];
      // Supabase renvoie 1000 lignes au plus par demande
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase.from("visit_stats").select("day,kind,label,total").gte("day", list[0]).order("day").order("kind").order("label").range(from, from + 999);
        if (!live) return;
        if (error) { setFailed(true); return; }
        all.push(...(data as Row[]));
        if (data.length < 1000) break;
      }
      setFailed(false); setRows(all);
    })();
    return () => { live = false; };
  }, [days]);

  if (failed) return <Card className="p-5"><p><strong>Les statistiques de visite ne sont pas encore disponibles.</strong> Exécutez site_features.sql dans Supabase, puis rechargez cette page.</p></Card>;
  if (!rows) return <Card className="p-5"><p>Chargement...</p></Card>;

  const top = (kind: string): [string, number][] => {
    const sum = new Map<string, number>();
    rows.filter(r => r.kind === kind).forEach(r => sum.set(r.label, (sum.get(r.label) ?? 0) + r.total));
    return [...sum].sort((a, b) => b[1] - a[1]);
  };
  const visits = top("visit")[0]?.[1] ?? 0;
  const bookings = received.filter(d => d && isoDay(new Date(d)) >= list[0]).length;
  const contacts = top("click").reduce((n, r) => n + r[1], 0);
  const chart = list.map(day => ({ label: day.slice(8) + "/" + day.slice(5, 7), value: rows.find(r => r.kind === "visit" && r.day === day)?.total ?? 0 }));
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Visiteurs du site</h2>
        <select aria-label="Période" value={days} onChange={e => setDays(Number(e.target.value))} className="px-3 py-2 rounded-lg bg-white">
          <option value={7}>7 derniers jours</option><option value={30}>30 derniers jours</option><option value={90}>90 derniers jours</option>
        </select>
      </div>
      <Card className="p-5">
        <dl className="flex flex-wrap gap-x-12 gap-y-4 mb-5">
          {[["Visites", visits], ["Réservations reçues", bookings], ["Clics WhatsApp et appel", contacts]].map(([label, n]) => <div key={label}><dt className="muted">{label}</dt><dd className="text-2xl font-bold tabular-nums">{n}</dd></div>)}
        </dl>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={chart}>
            <CartesianGrid stroke="rgba(27,42,74,0.08)" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#56637F" }} axisLine={false} tickLine={false} minTickGap={24} />
            <YAxis allowDecimals={false} width={36} tick={{ fontSize: 12, fill: "#56637F" }} axisLine={false} tickLine={false} />
            <Tooltip cursor={{ fill: "rgba(27,42,74,0.05)" }} contentStyle={{ border: "1px solid rgba(27,42,74,0.14)", borderRadius: 4 }} />
            <Bar dataKey="value" name={tr("Visites")} fill="#1B2A4A" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <div className="grid gap-5 md:grid-cols-2">
        <Top title="Activités les plus ouvertes" rows={top("activity")} />
        <Top title="D'où viennent les visiteurs" rows={top("source")} />
        <Top title="Packs ouverts" rows={top("pack")} />
        <Top title="Pages vues" rows={top("page")} />
        <Top title="Langue" rows={top("lang").map(([l, n]) => [LANG[l] ?? l, n])} />
        <Top title="Appareil et contact" rows={[...top("device"), ...top("click").map(([l, n]): [string, number] => [`Clic ${l}`, n])]} />
      </div>
      <p className="muted">Une visite est comptée par onglet ouvert. L'équipe connectée à l'administration n'est pas comptée. Certains robots peuvent l'être.</p>
    </section>
  );
}
