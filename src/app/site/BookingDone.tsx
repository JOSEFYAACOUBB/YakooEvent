import { urlOf } from "../../lib/head";
import { CalendarPlus } from "lucide-react";
import { ltr } from "../../lib/i18n";
import { Rider } from "./scenery";
import TrackLink from "./TrackLink";
import { WhatsAppIcon } from "./WhatsApp";
import { useContent, useLang } from "./shared";

export type Sent = { lines: { name: string; amount: string; date: string }[]; phone: string; email: string; group: number; track: string };
const LOCALE = { fr: "fr-FR", en: "en-GB", ar: "ar-TN" };
const nextDay = (d: string) => new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10);
const compact = (d: string) => d.replace(/-/g, "");
const escape = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

/** Un événement « journée entière » par date, marqué comme provisoire. */
function calendarFile(days: [string, string[]][], title: string, note: string, place: string) {
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Yakoo Events//Reservation//FR",
    ...days.flatMap(([d, names], i) => ["BEGIN:VEVENT", `UID:${stamp}-${i}@yakoo-event`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${compact(d)}`, `DTEND;VALUE=DATE:${compact(nextDay(d))}`,
      `SUMMARY:${escape(title)}`, `DESCRIPTION:${escape(`${names.join(", ")}\n${note}`)}`, `LOCATION:${escape(place)}`, "STATUS:TENTATIVE", "END:VEVENT"]), "END:VCALENDAR"];
  // La norme limite une ligne à 75 octets : la suite commence par une espace
  const fold = (line: string) => {
    let out = "", size = 0;
    for (const ch of line) {
      const n = new TextEncoder().encode(ch).length;
      if (size + n > 74) { out += "\r\n "; size = 1; }
      out += ch; size += n;
    }
    return out;
  };
  return lines.map(fold).join("\r\n") + "\r\n";
}

export default function BookingDone({ sent, onReset }: { sent: Sent; onReset: () => void }) {
  const { lang, t, to } = useLang();
  const text = useContent();
  const long = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString(LOCALE[lang], { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const iso = (s: string) => (lang === "ar" ? ltr(s) : s);
  const days = [...new Set(sent.lines.map((l) => l.date))].filter(Boolean).sort()
    .map((d): [string, string[]] => [d, sent.lines.filter((l) => l.date === d).map((l) => t(l.name))]);
  // Dernière page de l'histoire : la leur
  const [first, names] = days[0] ?? ["", []];
  const list = new Intl.ListFormat(LOCALE[lang], { type: "conjunction" });
  const short = names.length > 4 ? [...names.slice(0, 3), t(`${names.length - 3} autres choix`)] : names;
  const when = first && new Date(`${first}T12:00:00`).toLocaleDateString(LOCALE[lang], { weekday: "long", day: "numeric", month: "long" });
  const scene = [when.charAt(0).toUpperCase() + when.slice(1), sent.group > 0 && t(`${sent.group} personne${sent.group > 1 ? "s" : ""}`), list.format(short)].filter(Boolean).join(lang === "ar" ? "، " : ", ");

  const title = `Yakoo Events (${t("à confirmer")})`;
  const note = t("Demande envoyée, en attente de confirmation par Yakoo Events.");

  const download = () => {
    const url = URL.createObjectURL(new Blob([calendarFile(days, title, note, text("footer_address"))], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "yakoo-events.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  const google = days.length === 1 && `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: "TEMPLATE", text: title, dates: `${compact(days[0][0])}/${compact(nextDay(days[0][0]))}`, details: `${days[0][1].join(", ")}\n${note}`, location: text("footer_address"),
  })}`;
  const invite = [t("On prépare une sortie avec Yakoo Events !"), ...days.map(([d, names]) => `${long(d)} : ${names.join(lang === "ar" ? "، " : ", ")}`),
    t("La date reste à confirmer."), urlOf("/", lang)].join("\n");

  return (
    <div className="done">
      <div className="done-ride" aria-hidden="true"><div><Rider /></div></div>
      <h3 role="status" style={{ fontSize: "1.75rem" }}>{t("Demande envoyée")}</h3>
      {days.length === 1 && <p className="ending"><span>{scene}.</span> <strong>{t("Votre journée commence ici.")}</strong></p>}
      {days.length > 1 && <p className="ending"><strong>{t("Votre aventure commence ici.")}</strong></p>}
      <div className="recap">
        {days.map(([d]) => (
          <div key={d}>
            <h4>{long(d)}</h4>
            <ul>{sent.lines.filter((l) => l.date === d).map((l) => <li key={l.name}><span>{t(l.name)}</span><span>{t(l.amount)}</span></li>)}</ul>
          </div>
        ))}
      </div>
      <div>
        <h4>{t("Et maintenant ?")}</h4>
        <ol className="next">
          <li>{t("Nous vous contacterons sous 24h au {x}.", { x: iso(sent.phone) })}</li>
          <li>{t("Nous vérifions ensemble la date, le programme et le prix.")}</li>
          <li>{t(sent.email ? "Vous recevrez aussi un email dès que la réservation sera confirmée." : "Votre journée est réservée dès que nous vous la confirmons.")}</li>
        </ol>
      </div>
      <div className="done-actions">
        <TrackLink track={sent.track} />
        <a className="btn btn-amber" href={`https://wa.me/?text=${encodeURIComponent(invite)}`} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={22} />{t("Prévenir mon groupe")}</a>
        <button type="button" className="btn btn-line" onClick={download}><CalendarPlus size={20} />{t("Ajouter à mon agenda")}</button>
        {google && <a className="btn btn-line" href={google} target="_blank" rel="noopener noreferrer">{t("Google Agenda")}</a>}
      </div>
      <a className="done-prep" href={to("/preparer")}>{t("Que faut-il apporter ? Préparez votre journée")}</a>
      <button type="button" className="day-clear" onClick={onReset}>{t("Nouvelle réservation")}</button>
    </div>
  );
}
