/** @jsxImportSource ./i18n */
import { tr } from "./i18n";
import { useState } from "react";
import { BarChart2, CalendarPlus, ImagePlus, MessageCircle, Phone, Tag, Type, Wallet } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FAR, MID, NAVY, pines, ridge } from "../site/scenery";
import { FlagPole } from "../site/tunisia";
import { CreditNotice } from "./Credits";
import { type Page, type Reservation, StatusBadge, isoDay, waLink } from "./shared";

const ART = { far: ridge(11, 10, 90, 7, 200), mid: ridge(29, 50, 90, 6, 200), trees: pines(7, 180, 22, 50, 15, 200) };
const QUICK: [typeof Tag, string, Page, string?][] = [
  [CalendarPlus, "Ajouter une réservation", "reservations", "nouvelle"], [Wallet, "Noter une dépense", "finances", "depense"], [ImagePlus, "Ajouter des photos", "gallery"],
  [Tag, "Changer un prix", "packs"], [Type, "Modifier les textes du site", "content"], [BarChart2, "Voir les graphiques", "stats"],
];
const plural = (n: number, one: string, many = one + "s") => `${n} ${n > 1 ? many : one}`;

export default function DashboardPage({ reservations, unread, pendingReviews, onNavigate, onOpen, onConfirm }: {
  reservations: Reservation[]; unread: number; pendingReviews: number;
  onNavigate: (p: Page, part?: string) => void; onOpen: (id: string) => void; onConfirm: (id: string) => void;
}) {
  const [period, setPeriod] = useState<"jours" | "mois">("mois");
  const now = new Date(), today = isoDay(now);
  const inDays = (n: number) => isoDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));

  const waiting = reservations.filter(r => r.status === "En attente").sort((a, b) => a.day.localeCompare(b.day));
  const upcoming = reservations.filter(r => r.status !== "Annulée" && r.day >= today).sort((a, b) => a.day.localeCompare(b.day));
  const week = upcoming.filter(r => r.status === "Confirmée" && r.day <= inDays(7));

  const chart = period === "jours"
    ? Array.from({ length: 30 }, (_, i) => { const d = inDays(i - 29); return { label: `${d.slice(8)}/${d.slice(5, 7)}`, n: reservations.filter(r => r.receivedAt && isoDay(new Date(r.receivedAt)) === d).length }; })
    : Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1), key = isoDay(d).slice(0, 7);
      return { label: d.toLocaleDateString("fr-FR", { month: "short" }), n: reservations.filter(r => r.receivedAt && isoDay(new Date(r.receivedAt)).startsWith(key)).length };
    });

  // Une réservation peut contenir plusieurs activités
  const counts = new Map<string, number>();
  reservations.filter(r => r.status !== "Annulée").forEach(r => r.activity.split(", ").filter(Boolean).forEach(a => counts.set(a, (counts.get(a) ?? 0) + 1)));
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 6);

  const headline = waiting.length ? `${plural(waiting.length, "réservation")} à confirmer`
    : unread ? `${plural(unread, "message")} à lire`
      : week.length ? `${plural(week.length, "sortie")} dans les 7 jours` : "Tout est à jour";

  return (
    <div className="space-y-5">
      <section className="board">
        <div>
          <p className="first-letter:uppercase">{now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h2>{headline}</h2>
        </div>
        <svg viewBox="0 0 1440 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <path d={ART.far} fill={FAR} /><g transform="translate(930 190)"><FlagPole height={150} scale={0.62} /></g>
          <path d={ART.mid} fill={MID} /><path d={ART.trees} fill={NAVY} />
        </svg>
      </section>

      <CreditNotice onOpen={() => onNavigate("finances")} />

      <section className="todo" aria-label="À traiter">
        <button onClick={() => onNavigate("reservations")}><strong>{waiting.length}</strong><span>À confirmer</span></button>
        <button onClick={() => onNavigate("messages")}><strong>{unread}</strong><span>{unread > 1 ? "Messages non lus" : "Message non lu"}</span></button>
        <button onClick={() => onNavigate("reviews")}><strong>{pendingReviews}</strong><span>Avis à valider</span></button>
        <button onClick={() => onNavigate("calendar")}><strong>{week.reduce((n, r) => n + r.persons, 0)}</strong><span>Personnes attendues sous 7 jours</span></button>
      </section>

      <section aria-labelledby="quick">
        <h2 id="quick" className="text-lg font-semibold mb-3">Que voulez-vous faire ?</h2>
        <div className="quick">
          {QUICK.map(([Icon, label, page, part]) => <button key={label} onClick={() => onNavigate(page, part)}><Icon size={22} aria-hidden="true" /><span>{label}</span></button>)}
        </div>
      </section>

      <div className="dash">
        <section className="card">
          <div className="card-head"><h3>À confirmer</h3><button className="a-btn a-btn-line btn-sm" onClick={() => onNavigate("reservations")}>Toutes les réservations</button></div>
          {waiting.length === 0 && <p className="empty">Aucune demande en attente.</p>}
          {waiting.slice(0, 6).map(r => (
            <div key={r.id} className="row flex-wrap wait-row">
              <Day day={r.day} late={r.day < today} />
              <button className="grow text-start" onClick={() => onOpen(r.id)}><b translate="no">{r.client}</b><span className="muted">{r.activity || "Activité non précisée"}, {r.persons} pers.</span></button>
              <span className="flex gap-1.5">
                {r.phone && <a className="a-btn a-btn-line btn-icon" href={`tel:${r.phone.replace(/[^+\d]/g, "")}`} aria-label={`Appeler ${r.client}`} title="Appeler"><Phone size={16} /></a>}
                {r.phone && <a className="a-btn a-btn-line btn-icon" href={waLink(r)} target="_blank" rel="noopener" aria-label={`Écrire à ${r.client} sur WhatsApp`} title="WhatsApp"><MessageCircle size={16} /></a>}
                <button className="a-btn a-btn-amber" onClick={() => onConfirm(r.id)}>Confirmer</button>
              </span>
            </div>
          ))}
        </section>
        <section className="card">
          <div className="card-head"><h3>Prochaines sorties</h3><button className="a-btn a-btn-line btn-sm" onClick={() => onNavigate("calendar")}>Calendrier</button></div>
          {upcoming.length === 0 && <p className="empty">Aucune sortie prévue.</p>}
          {upcoming.slice(0, 6).map(r => (
            <button key={r.id} className="row" onClick={() => onOpen(r.id)}>
              <Day day={r.day} />
              <span className="grow"><b>{r.activity || r.client}</b><span className="muted">{r.client}, {r.persons} pers.</span></span>
              <StatusBadge status={r.status} />
            </button>
          ))}
        </section>
      </div>

      <div className="dash">
        <section className="card">
          <div className="card-head">
            <h3>Demandes reçues</h3>
            <select aria-label="Période" value={period} onChange={e => setPeriod(e.target.value as typeof period)} className="px-2"><option value="mois">12 derniers mois</option><option value="jours">30 derniers jours</option></select>
          </div>
          <div className="p-5 ps-1">
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={chart}>
                <CartesianGrid stroke="rgba(27,42,74,0.1)" vertical={false} />
                <XAxis dataKey="label" tickFormatter={tr} tick={{ fontSize: 13, fill: "#56637F" }} axisLine={false} tickLine={false} minTickGap={8} />
                <YAxis allowDecimals={false} width={38} tick={{ fontSize: 13, fill: "#56637F" }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "rgba(27,42,74,0.05)" }} formatter={(v: number) => [v, tr("Demandes")]} />
                <Bar dataKey="n" fill="#F5A623" maxBarSize={38} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="card">
          <div className="card-head"><h3>Activités les plus demandées</h3></div>
          <div className="p-5 space-y-3.5">
            {top.length === 0 && <p className="muted">Les activités apparaîtront avec les premières réservations.</p>}
            {top.map(([name, n]) => (
              <div key={name}>
                <div className="flex justify-between gap-3 mb-1"><span className="truncate">{name}</span><b>{n}</b></div>
                <div className="bar"><i style={{ width: `${(n / top[0][1]) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Day({ day, late = false }: { day: string; late?: boolean }) {
  const d = day ? new Date(day + "T12:00:00") : null;
  return <span className={`day ${late ? "late" : ""}`} title={late ? "Date passée" : undefined}><b>{d ? d.getDate() : "?"}</b><small>{d ? d.toLocaleDateString("fr-FR", { month: "short" }) : "date"}</small></span>;
}
