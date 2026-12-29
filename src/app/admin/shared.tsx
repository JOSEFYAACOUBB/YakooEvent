/** @jsxImportSource ./i18n */
import { isTrack, trackPath } from "../../lib/tracking";
import { waUrl } from "../../lib/whatsapp";
import { createContext, useContext, useEffect, useState } from "react";

export type Lang = "fr" | "ar";

interface LangCtx { lang: Lang; setLang: (l: Lang) => void; tr: (text: string) => string; }

export const LanguageContext = createContext<LangCtx>({
  lang: "fr", setLang: () => { },
  tr: (t) => t,
});

export const useLang = () => useContext(LanguageContext);

export type Page =
  | "dashboard" | "reservations" | "activities" | "packs"
  | "reviews" | "faq" | "content" | "sponsors" | "stats"
  | "users" | "settings" | "finances" | "contacts" | "materiel"
  | "calendar" | "tasks" | "tickets" | "loyalty" | "services" | "social" | "booking" | "messages" | "gallery";

export type ReservationStatus = "Confirmée" | "En attente" | "Annulée";

export interface Reservation {
  id: string; client: string; phone: string; activity: string;
  /** Date de l'activité : AAAA-MM-JJ, et sa version affichée */
  day: string; date: string;
  persons: number; pack: string; status: ReservationStatus;
  receivedAt: string; received: string; internalNote: string;
  /** Donné par le client pour recevoir la confirmation ; vide sinon. */
  email: string;
  /** Location seule : ne compte pas dans la limite de personnes par jour. */
  rentalOnly: boolean;
  /** Heure d'arrivée convenue, HH:MM ; vide si elle n'est pas fixée. */
  arrival: string;
  /** Code du lien de suivi privé ; vide pour une ancienne réservation. */
  track: string;
  /** Motif envoyé au client quand la réservation est annulée. */
  cancelReason: string;
}
export type ReservationInput = Pick<Reservation, "client" | "phone" | "activity" | "day" | "persons" | "pack" | "status" | "internalNote" | "arrival" | "cancelReason">;

const DB_STATUS: Record<ReservationStatus, string> = { "Confirmée": "confirmed", "Annulée": "cancelled", "En attente": "pending" };
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const frDay = (day: string) => day ? day.split("-").reverse().join("/") : "";

export function toReservation(r: any): Reservation {
  const day = String(r.reservation_date ?? "").slice(0, 10);
  return {
    id: String(r.id), client: r.contact_name || "Anonyme", phone: r.contact_phone || "", activity: r.activity_name || "",
    day, date: frDay(day), persons: r.group_size || 0, pack: r.notes || "",
    status: r.status === "confirmed" ? "Confirmée" : r.status === "cancelled" ? "Annulée" : "En attente",
    receivedAt: r.created_at ?? "", received: r.created_at ? new Date(r.created_at).toLocaleDateString("fr-FR") : "",
    internalNote: r.internal_note || "",
    email: typeof r.booking_details?.email === "string" ? r.booking_details.email : "",
    rentalOnly: r.booking_details?.rental_only === true,
    arrival: String(r.reservation_time ?? "").slice(0, 5),
    cancelReason: r.cancel_reason || "",
    track: isTrack(String(r.booking_details?.track ?? "")) ? r.booking_details.track : "",
  };
}
/** Colonnes à enregistrer : seulement les champs fournis. */
export function toRow(r: Partial<ReservationInput>) {
  const row: Record<string, unknown> = {};
  if (r.client !== undefined) row.contact_name = r.client;
  if (r.phone !== undefined) row.contact_phone = r.phone;
  if (r.activity !== undefined) row.activity_name = r.activity;
  if (r.day !== undefined) row.reservation_date = r.day;
  if (r.persons !== undefined) row.group_size = r.persons;
  if (r.pack !== undefined) row.notes = r.pack;
  if (r.internalNote !== undefined) row.internal_note = r.internalNote;
  if (r.arrival !== undefined) row.reservation_time = r.arrival || null;
  if (r.cancelReason !== undefined) row.cancel_reason = r.cancelReason.trim() || null;
  if (r.status !== undefined) row.status = DB_STATUS[r.status];
  return row;
}

/** Message WhatsApp prêt à envoyer, dans la langue choisie par le client sur le site. */
export function waLink(r: Reservation) {
  const lang = /Langue du client : (arabe|anglais)/.exec(r.pack)?.[1];
  const what = r.activity ? ` (${r.activity})` : "";
  const text = lang === "arabe"
    ? { "Confirmée": `مرحبا ${r.client}، تم تأكيد حجزكم لدى Yakoo Events${what} يوم ${r.date} لعدد ${r.persons} من الأشخاص.`, "En attente": `مرحبا ${r.client}، وصلنا طلب حجزكم لدى Yakoo Events${what} يوم ${r.date} لعدد ${r.persons} من الأشخاص.`, "Annulée": `مرحبا ${r.client}، تم إلغاء حجزكم لدى Yakoo Events${what} يوم ${r.date}.` }[r.status]
    : lang === "anglais"
      ? { "Confirmée": `Hello ${r.client}, your Yakoo Events booking${what} on ${r.date} for ${r.persons} people is confirmed.`, "En attente": `Hello ${r.client}, we have received your Yakoo Events booking request${what} for ${r.date}, ${r.persons} people.`, "Annulée": `Hello ${r.client}, your Yakoo Events booking${what} on ${r.date} has been cancelled.` }[r.status]
      : { "Confirmée": `Bonjour ${r.client}, votre réservation Yakoo Events${what} du ${r.date} pour ${r.persons} personnes est confirmée.`, "En attente": `Bonjour ${r.client}, nous avons bien reçu votre demande de réservation Yakoo Events${what} du ${r.date} pour ${r.persons} personnes.`, "Annulée": `Bonjour ${r.client}, votre réservation Yakoo Events${what} du ${r.date} est annulée.` }[r.status];
  const code = lang === "arabe" ? "ar" : lang === "anglais" ? "en" : "fr";
  const follow = r.track && { fr: "Suivre la réservation :", en: "Follow your booking:", ar: "متابعة الحجز:" }[code] + ` ${__SITE_URL__}${trackPath(r.track, code)}`;
  const why = r.status === "Annulée" ? r.cancelReason : "";
  return waUrl(r.phone, [text, why, follow].filter(Boolean).join("\n"));
}

/** Transforme une erreur Supabase en exception (le client ne le fait pas). */
export async function must(query: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await query;
  if (error) throw new Error(error.message);
}

/** Télécharge un CSV lisible par Excel (UTF-8, séparateur « ; »). */
export function downloadCsv(name: string, headers: string[], rows: (string | number)[][]) {
  // Une cellule saisie par un visiteur et commençant par = + - @ serait exécutée par Excel
  const cell = (v: string | number) => {
    const text = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? "'" + v : String(v);
    return `"${text.replace(/"/g, '""')}"`;
  };
  const csv = "\uFEFF" + [headers, ...rows].map(row => row.map(cell).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function StatusBadge({ status }: { status: ReservationStatus }) {
  return <span className={`tag ${status === "Confirmée" ? "tag-ok" : status === "Annulée" ? "tag-no" : "tag-wait"}`}>{status}</span>;
}

export function Card({ children, className = "", style, onClick }: { children: React.ReactNode; className?: string; style?: React.CSSProperties; onClick?: () => void }) {
  return <div onClick={onClick} style={style} className={`card ${className}`}>{children}</div>;
}

export function initials(name: string) {
  return name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();
}

const avatarColors = ["#1B2A4A", "#3B4C74", "#56637F", "#8F5400"];

export function avatarColor(name: string) { return avatarColors[name.charCodeAt(0) % avatarColors.length]; }

export function ConfirmDialog({ message, onConfirm, onCancel, action = "Supprimer" }: {
  message: string; onConfirm: () => void; onCancel: () => void; action?: string;
}) {
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-label={message}>
      <div className="absolute inset-0 bg-[#142039]/60" onClick={onCancel} />
      <div className="relative card p-6 w-full max-w-md">
        <p className="text-base font-semibold mb-6">{message}</p>
        <div className="flex gap-3 justify-end">
          <button autoFocus onClick={onCancel} className="a-btn a-btn-line">Garder</button>
          <button onClick={onConfirm} className="a-btn btn-red">{action}</button>
        </div>
      </div>
    </div>
  );
}

let ask: ((message: string, action: string) => Promise<boolean>) | null = null;
/** Demande une confirmation, dans le style de l'administration. */
export const confirmAction = (message: string, action = "Supprimer") => ask ? ask(message, action) : Promise.resolve(false);
export function ConfirmHost() {
  const [q, setQ] = useState<{ message: string; action: string; done: (ok: boolean) => void } | null>(null);
  useEffect(() => {
    ask = (message, action) => new Promise(done => setQ({ message, action, done }));
    return () => { ask = null; };
  }, []);
  if (!q) return null;
  const close = (ok: boolean) => { q.done(ok); setQ(null); };
  return <ConfirmDialog message={q.message} action={q.action} onConfirm={() => close(true)} onCancel={() => close(false)} />;
}

export const pageTitles: Record<Page, string> = {
  dashboard: "Accueil", reservations: "Réservations",
  activities: "Activités", packs: "Packs & Tarifs",
  reviews: "Avis clients", faq: "Questions fréquentes", content: "Contenu du site",
  sponsors: "Sponsors", stats: "Statistiques", users: "Équipe",
  settings: "Paramètres", finances: "Finances",
  contacts: "Contacts", materiel: "Matériel",
  calendar: "Calendrier", tasks: "Liste des Tâches",
  tickets: "Tickets Support", loyalty: "Carte de Fidélité",
  booking: "Options de réservation", messages: "Messages",
  gallery: "Galerie photo",
  services: "Services Offerts", social: "Réseaux Sociaux",
};

export type TaskPriority = "Haute" | "Moyenne" | "Basse";

export const priorityColors: Record<TaskPriority, { bg: string; text: string; dot: string }> = {
  "Haute": { bg: "rgba(200,50,31,0.1)", text: "#B3261A", dot: "#C8321F" },
  "Moyenne": { bg: "rgba(245,166,35,0.12)", text: "#8F5400", dot: "#F5A623" },
  "Basse": { bg: "rgba(46,139,87,0.1)", text: "#1F6B40", dot: "#2E8B57" },
};
