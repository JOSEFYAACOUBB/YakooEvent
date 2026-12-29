/** @jsxImportSource ./i18n */
import { tr } from "./i18n";
import { toast } from "./i18n/toast";
import { trackPath } from "../../lib/tracking";
import { downloadReservationPdf } from "./reservationPdf";
import { useEffect, useMemo, useState } from "react";
import { ExportButtons } from "./ExportButtons";
import { ChevronLeft, ChevronRight, MessageCircle, Phone, Plus, FileDown, Link2, Mail, Printer, Search, Trash2, X } from "lucide-react";
import { supabase } from "../../supabaseClient";
import { type Reservation, type ReservationInput, type ReservationStatus, StatusBadge, confirmAction, downloadCsv, isoDay, waLink } from "./shared";

const STATUSES: ReservationStatus[] = ["En attente", "Confirmée", "Annulée"];
const PER_PAGE = 12;
const empty: ReservationInput = { client: "", phone: "", activity: "", day: "", persons: 1, pack: "", status: "En attente", internalNote: "", arrival: "", cancelReason: "" };

/** Motifs courants, écrits dans la langue du client. */
const REASONS: { label: string; fr: string; en: string; ar: string }[] = [
  { label: "Météo", fr: "La météo annoncée ne permet pas de faire cette sortie en toute sécurité.", en: "The weather forecast does not allow us to run this outing safely.", ar: "حالة الطقس المتوقعة لا تسمح بتنظيم هذه الخرجة في ظروف آمنة." },
  { label: "Date complète", fr: "Nous sommes complets à cette date. Nous serions heureux de vous accueillir un autre jour.", en: "We are fully booked on this date. We would be happy to welcome you on another day.", ar: "كل الأماكن محجوزة في هذا التاريخ. يسعدنا استقبالكم في يوم آخر." },
  { label: "Activité indisponible", fr: "L'activité choisie n'est pas disponible à cette date.", en: "The activity you chose is not available on this date.", ar: "النشاط الذي اخترتموه غير متاح في هذا التاريخ." },
  { label: "Demande du client", fr: "Votre réservation a été annulée à votre demande.", en: "Your booking has been cancelled at your request.", ar: "تم إلغاء حجزكم بطلب منكم." },
];
const clientLang = (notes: string) => /Langue du client : arabe/.test(notes) ? "ar" : /Langue du client : anglais/.test(notes) ? "en" : "fr";

export default function ReservationsPage({ reservations, openId, onOpen, onDelete, onAdd, onUpdate }: {
  reservations: Reservation[]; openId: string | null;
  onOpen: (id: string | null) => void;
  onDelete: (id: string) => Promise<boolean>;
  onAdd: (r: ReservationInput) => Promise<boolean>;
  onUpdate: (id: string, fields: Partial<ReservationInput>) => Promise<boolean>;
}) {
  const [status, setStatus] = useState<ReservationStatus | "Toutes">("Toutes");
  const [search, setSearch] = useState("");
  const [activity, setActivity] = useState("");
  const [when, setWhen] = useState<"tout" | "avenir" | "passe">("tout");
  const [sort, setSort] = useState<"recu" | "date">("recu");
  const [page, setPage] = useState(1);
  // « /reservations/nouvelle » ouvre directement la fiche vide
  const adding = openId === "nouvelle", setAdding = (on: boolean) => onOpen(on ? "nouvelle" : null);
  const [activities, setActivities] = useState<string[]>([]);
  const [packs, setPacks] = useState<string[]>([]);

  useEffect(() => {
    supabase.from("activities").select("title").then(({ data }) => setActivities([...new Set((data ?? []).map(a => a.title as string))].sort()));
    supabase.from("packs").select("tier").order("price").then(({ data }) => setPacks((data ?? []).map(p => p.tier as string)));
  }, []);

  const today = isoDay(new Date());
  const booked = useMemo(() => [...new Set(reservations.flatMap(r => r.activity.split(", ").filter(Boolean)))].sort(), [reservations]);
  const matching = reservations.filter(r => {
    const q = search.trim().toLowerCase(), digits = q.replace(/\D/g, "");
    return (!q || `${r.client} ${r.activity} ${r.pack}`.toLowerCase().includes(q) || (digits.length > 2 && r.phone.replace(/\D/g, "").includes(digits)))
      && (!activity || r.activity.split(", ").includes(activity))
      && (when === "tout" || (when === "avenir") === (r.day >= today));
  });
  const shown = matching.filter(r => status === "Toutes" || r.status === status)
    .sort((a, b) => sort === "recu" ? b.receivedAt.localeCompare(a.receivedAt) : when === "passe" ? b.day.localeCompare(a.day) : a.day.localeCompare(b.day));
  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE)), current = Math.min(page, pages);
  const open = openId ? reservations.find(r => r.id === openId) : undefined;
  const filter = (fn: () => void) => { fn(); setPage(1); };

  return (
    <div>
      <div className="card">
        <div className="a-tabs" role="group" aria-label="Statut">
          {(["Toutes", ...STATUSES] as const).map(s => (
            <button key={s} aria-pressed={status === s} onClick={() => filter(() => setStatus(s))}>{s === "Confirmée" ? "Confirmées" : s === "Annulée" ? "Annulées" : s}<b>{s === "Toutes" ? matching.length : matching.filter(r => r.status === s).length}</b></button>
          ))}
        </div>
        <div className="filters">
          <div className="find"><Search size={16} aria-hidden="true" /><input type="search" aria-label="Rechercher" placeholder="Nom, téléphone, activité" value={search} onChange={e => filter(() => setSearch(e.target.value))} /></div>
          <select aria-label="Activité" value={activity} onChange={e => filter(() => setActivity(e.target.value))}><option value="">Toutes les activités</option>{booked.map(a => <option key={a}>{a}</option>)}</select>
          <select aria-label="Période" value={when} onChange={e => filter(() => setWhen(e.target.value as typeof when))}><option value="tout">Toutes les dates</option><option value="avenir">À venir</option><option value="passe">Passées</option></select>
          <select aria-label="Trier" value={sort} onChange={e => filter(() => setSort(e.target.value as typeof sort))}><option value="recu">Dernières reçues</option><option value="date">Par date de sortie</option></select>
          <ExportButtons disabled={!shown.length} pdf={() => ({
            name: "reservations", title: "Réservations", note: status === "Toutes" ? undefined : status,
            totals: [["Réservations", shown.length], ["Confirmées", shown.filter(r => r.status === "Confirmée").length], ["En attente", shown.filter(r => r.status === "En attente").length], ["Personnes", shown.filter(r => r.status !== "Annulée").reduce((n, r) => n + r.persons, 0)]],
            tables: [{ columns: [{ label: "Client", width: 22 }, { label: "Téléphone", width: 17 }, { label: "Activité", width: 29 }, { label: "Date", width: 12 }, { label: "Pers.", width: 7, end: true }, { label: "Statut", width: 13 }], rows: shown.map(r => [r.client, r.phone, r.activity, r.date, r.persons, tr(r.status)]) }],
          })} excel={() => downloadCsv("reservations", ["Client", "Téléphone", "Email", "Activité", "Date", "Personnes", "Détails", "Statut", "Reçu le", "Note interne", "ID"],
            shown.map(r => [r.client, r.phone, r.email, r.activity, r.date, r.persons, r.pack, r.status, r.received, r.internalNote, r.id]))} />
          <button className="a-btn a-btn-amber" onClick={() => setAdding(true)}><Plus size={17} /> Ajouter</button>
        </div>
        {shown.length === 0 ? <p className="empty">{reservations.length ? "Aucune réservation ne correspond à ces filtres." : "Les demandes envoyées depuis le site arriveront ici."}</p> : (
          <table className="list">
            <thead><tr><th>Client</th><th>Activité</th><th>Date</th><th>Pers.</th><th className="c-got">Reçue le</th><th>Statut</th><th><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>
              {shown.slice((current - 1) * PER_PAGE, current * PER_PAGE).map(r => (
                <tr key={r.id} onClick={() => onOpen(r.id)}>
                  <td className="c-who"><button className="name" translate="no">{r.client}</button><div className="muted" dir="ltr" style={{ textAlign: "start" }}>{r.phone}</div></td>
                  <td className="c-what"><span className="block max-w-[260px] truncate" title={r.activity}>{r.activity}</span></td>
                  <td className="c-when whitespace-nowrap"><span className={r.status === "En attente" && r.day < today ? "late" : ""}>{r.date}</span></td>
                  <td className="c-nb">{r.persons}</td>
                  <td className="c-got muted whitespace-nowrap">{r.received}</td>
                  <td className="c-status"><StatusBadge status={r.status} /></td>
                  <td className="c-acts" onClick={e => e.stopPropagation()}>
                    <div className="a-acts">
                      {r.status === "En attente" && <button className="a-btn a-btn-amber btn-sm" onClick={() => onUpdate(r.id, { status: "Confirmée" })}>Confirmer</button>}
                      {r.phone && <a className="a-btn a-btn-line btn-sm" href={waLink(r)} target="_blank" rel="noopener" aria-label={`Écrire à ${r.client} sur WhatsApp`}><MessageCircle size={15} /><span className="wa-text">WhatsApp</span></a>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {pages > 1 && (
          <div className="flex items-center justify-between gap-3 px-5 py-3">
            <span className="muted">{(current - 1) * PER_PAGE + 1} à {Math.min(current * PER_PAGE, shown.length)} sur {shown.length}</span>
            <span className="flex items-center gap-2">
              <button className="a-btn a-btn-line btn-icon" aria-label="Page précédente" disabled={current === 1} onClick={() => setPage(current - 1)}><ChevronLeft size={17} className="rtl:rotate-180" /></button>
              {current} / {pages}
              <button className="a-btn a-btn-line btn-icon" aria-label="Page suivante" disabled={current === pages} onClick={() => setPage(current + 1)}><ChevronRight size={17} className="rtl:rotate-180" /></button>
            </span>
          </div>
        )}
      </div>

      {open && <Sheet key={open.id} item={open} activities={activities} packs={packs} onClose={() => onOpen(null)}
        onSave={fields => onUpdate(open.id, fields)}
        onDelete={async () => { if (await confirmAction(`Supprimer définitivement la réservation de ${open.client} ? Pour garder une trace, choisissez plutôt le statut « Annulée ».`) && await onDelete(open.id)) onOpen(null); }} />}
      {adding && <Sheet activities={activities} packs={packs} onClose={() => setAdding(false)} onSave={f => onAdd({ ...empty, ...f })} />}
    </div>
  );
}

/** Fiche d'une réservation : création, ou modification si `item` est fourni. */
function Sheet({ item, activities, packs, onClose, onSave, onDelete }: {
  item?: Reservation; activities: string[]; packs: string[]; onClose: () => void;
  onSave: (fields: Partial<ReservationInput>) => Promise<boolean>; onDelete?: () => void;
}) {
  const start = useMemo<ReservationInput>(() => item ? { client: item.client, phone: item.phone, activity: item.activity, day: item.day, persons: item.persons, pack: item.pack, status: item.status, internalNote: item.internalNote, arrival: item.arrival, cancelReason: item.cancelReason } : empty, [item]);
  const [form, setForm] = useState(start);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [making, setMaking] = useState(false);
  const set = (fields: Partial<ReservationInput>) => setForm(f => ({ ...f, ...fields }));
  const changed = Object.fromEntries(Object.entries(form).filter(([k, v]) => v !== start[k as keyof ReservationInput])) as Partial<ReservationInput>;
  const dirty = Object.keys(changed).length > 0;
  // Le client reçoit le motif par email, sauf si la sortie est déjà passée
  const cancelling = !!item && form.status === "Annulée" && item.status !== "Annulée";
  const willMail = cancelling && !!item.email && form.day >= isoDay(new Date());
  const errors = { cancelReason: willMail && !form.cancelReason.trim() && "Expliquez au client pourquoi la réservation est annulée.", client: !form.client.trim() && "Indiquez un nom.", phone: !form.phone.trim() && "Indiquez un téléphone.", day: !form.day && "Choisissez une date.", persons: !(form.persons >= 1) && "Au moins 1 personne." };
  const close = async () => { if (!dirty || await confirmAction("Fermer sans enregistrer vos modifications ?", "Fermer sans enregistrer")) onClose(); };

  const save = async () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    setSaving(true);
    // Réservation rouverte : l'ancien motif ne compte plus
    if (item?.cancelReason && form.status !== "Annulée") changed.cancelReason = "";
    const ok = await onSave(item ? changed : { ...form, arrival: form.arrival || undefined, cancelReason: undefined });
    setSaving(false);
    if (ok) onClose();
  };
  const copyTrack = async (r: Reservation) => {
    const lang = clientLang(r.pack);
    try { await navigator.clipboard.writeText(__SITE_URL__ + trackPath(r.track, lang)); toast.success("Lien de suivi copié"); } catch { toast.error("Copie impossible sur ce navigateur"); }
  };
  const pdf = async (r: Reservation) => {
    setMaking(true);
    try { await downloadReservationPdf(r); } catch { toast.error("Le PDF n'a pas pu être créé. Réessayez."); }
    setMaking(false);
  };
  const err = (k: keyof typeof errors) => tried && errors[k] ? <small>{errors[k]}</small> : null;
  const bad = (k: keyof typeof errors) => tried && !!errors[k];

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={item ? `Réservation de ${item.client}` : "Nouvelle réservation"}>
      <div className="sheet-back" data-close onClick={close} />
      <div className="sheet-in">
        <div className="sheet-head">
          <div><h2>{item ? item.client : "Nouvelle réservation"}</h2>{item && <p style={{ color: "#D5DBE8" }}>Reçue le {item.received}</p>}</div>
          <button onClick={close} aria-label="Fermer" className="a-btn btn-icon no-print"><X size={20} /></button>
        </div>
        <div className="sheet-main">
          {item && (
            <div className="flex flex-wrap gap-2 no-print">
              {item.phone && <a className="a-btn a-btn-line" href={`tel:${item.phone.replace(/[^+\d]/g, "")}`}><Phone size={16} /> Appeler</a>}
              {item.phone && <a className="a-btn a-btn-line" href={waLink(item)} target="_blank" rel="noopener"><MessageCircle size={16} /> WhatsApp</a>}
              {item.email && <a className="a-btn a-btn-line" href={`mailto:${item.email}`} title="Reçoit un email à la confirmation ou à l'annulation"><Mail size={16} /> {item.email}</a>}
              <button className="a-btn a-btn-line" disabled={making || dirty} title={dirty ? "Enregistrez d'abord vos modifications" : undefined} onClick={() => pdf(item)}><FileDown size={16} /> {making ? "Création du PDF..." : "Télécharger PDF"}</button>
              {item.track && <button className="a-btn a-btn-line" onClick={() => copyTrack(item)}><Link2 size={16} /> Copier le lien de suivi</button>}
              <button className="a-btn a-btn-line" onClick={() => window.print()}><Printer size={16} /> Imprimer</button>
            </div>
          )}
          <div className="a-field">Statut
            <div className="choice">{STATUSES.map(s => <button key={s} type="button" aria-pressed={form.status === s} onClick={() => set({ status: s })}>{s}</button>)}</div>
          </div>
          {cancelling && (
            <div className="cancel-box">
              <label className="a-field">Motif de l'annulation<textarea rows={3} maxLength={600} dir="auto" value={form.cancelReason} aria-invalid={bad("cancelReason")} onChange={e => set({ cancelReason: e.target.value })} />{err("cancelReason")}</label>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Motifs courants">
                {REASONS.map(x => <button key={x.label} type="button" className="a-btn a-btn-line btn-sm" onClick={() => set({ cancelReason: x[clientLang(item.pack)] })}>{x.label}</button>)}
              </div>
              <p className="muted">{willMail ? `Ce motif sera envoyé à ${item.email} quand vous enregistrez.` : item.email ? "La date est passée : aucun email ne sera envoyé." : "Ce client n'a pas laissé d'email. Prévenez-le par téléphone ou WhatsApp."}</p>
            </div>
          )}
          {item?.status === "Annulée" && form.status === "Annulée" && item.cancelReason && <div className="cancel-box"><b>Motif de l'annulation</b><p dir="auto" translate="no" style={{ whiteSpace: "pre-line" }}>{item.cancelReason}</p></div>}
          <label className="a-field">Nom du client<input value={form.client} aria-invalid={bad("client")} onChange={e => set({ client: e.target.value })} />{err("client")}</label>
          <label className="a-field">Téléphone<input type="tel" value={form.phone} aria-invalid={bad("phone")} onChange={e => set({ phone: e.target.value })} />{err("phone")}</label>
          <label className="a-field">Activité<input value={form.activity} list="res-activities" placeholder="Choisir ou écrire" onChange={e => set({ activity: e.target.value })} /></label>
          <datalist id="res-activities">{[...packs.map(p => `Pack ${p}`), ...activities].map(a => <option key={a} value={a} />)}</datalist>
          <div className="pair">
            <label className="a-field">Date<input type="date" value={form.day} aria-invalid={bad("day")} onChange={e => set({ day: e.target.value })} />{err("day")}</label>
            <label className="a-field">Personnes<input type="number" min={1} value={form.persons || ""} aria-invalid={bad("persons")} onChange={e => set({ persons: Number(e.target.value) })} />{err("persons")}</label>
          </div>
          <label className="a-field">Heure d'arrivée<input type="time" value={form.arrival} onChange={e => set({ arrival: e.target.value })} /><span className="muted">Rappelée au client la veille. Vide : l'heure habituelle est utilisée.</span></label>
          <label className="a-field">Détails de la demande<textarea rows={5} value={form.pack} onChange={e => set({ pack: e.target.value })} /></label>
          <label className="a-field">Note interne, jamais visible par le client<textarea rows={3} value={form.internalNote} onChange={e => set({ internalNote: e.target.value })} /></label>
        </div>
        <div className="sheet-foot">
          {onDelete && <button className="a-btn btn-red" onClick={onDelete}><Trash2 size={16} /> Supprimer</button>}
          <button className="a-btn a-btn-amber" disabled={saving || (!!item && !dirty)} onClick={save}>{saving ? "Enregistrement..." : item ? "Enregistrer" : "Créer la réservation"}</button>
        </div>
      </div>
    </div>
  );
}
