import { newTrack } from "../../lib/tracking";
import { useEffect, useRef, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { api } from "../../lib/api";
import { published } from "../../lib/snapshot";
import { isEmail, usePublicForm } from "../../lib/forms";
import { BOOK, clearDay, declare, inDay, isGear, toggleDay, useDay } from "../../lib/day";
import BookingDone, { type Sent } from "./BookingDone";
import { ltr } from "../../lib/i18n";
import { PrivacyNote } from "./PrivacyNote";
import { today, useLang } from "./shared";
import { useDays } from "./useDays";
import { Tale } from "./Tale";

const DEFAULT_BOOKING_CATEGORIES = [
  {
    title: "Activités & Loisirs",
    options: [
      "Accrobranche", "Kayak", "Paintball", "Tyrolienne", "Mur d'escalade", 
      "Geo-searching", "Tir à l'arc", "Jeu d'entonnoire", "Billards Japonais", 
      "Twister Géant", "Jeu d'équilibre", "Atelier Robotique", "Jeu d'écrou", 
      "Jeux des fléchettes", "Jeux de labyrinthe"
    ]
  },
  {
    title: "Location de Matériels",
    options: [
      "Tentes Scoutes", "Lit pliable", "Dortoire", "Matériel de sécurité / Baudrier",
      "Équipements de Paintball", "Gilets de sauvetage & Kayaks"
    ]
  },
  {
    title: "Organisation d'Événements",
    options: [
      "Séminaire d'entreprise", "Team Building personnalisé", "Anniversaires & Fêtes",
      "Conférence / Espace Nature", "Sortie Scolaire / Club"
    ]
  }
];

type BookingCategory = { title: string; options: string[] };

/** Nombre avec − et +, qu'on peut aussi écrire directement. */
function Quantity({ value, min, step, unit, label, onChange }: { value: number; min: number; step: number; unit: string; label: string; onChange: (n: number) => void }) {
  const { t } = useLang();
  const [text, setText] = useState<string | null>(null);
  // « 20 شخصًا » → « شخصًا » : le mot suit le nombre en arabe
  const word = t(`${value} ${unit}`).replace(/[\d\u2066\u2069]/g, "").trim();
  const set = (n: number) => { setText(null); onChange(Math.min(10000, Math.max(min, n))); };
  return (
    <div className="qty">
      <button type="button" onClick={() => set(value - step)} aria-label={`${t("Moins")}, ${label}`}><Minus size={18} /></button>
      <label><input inputMode="numeric" aria-label={`${label}, ${word}`} value={text ?? value} onFocus={(e) => e.target.select()}
        onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(0, 5); setText(v); if (Number(v) >= min) onChange(Math.min(10000, Number(v))); }}
        onBlur={() => setText(null)} /><span aria-hidden="true">{word}</span></label>
      <button type="button" onClick={() => set(value + step)} aria-label={`${t("Plus")}, ${label}`}><Plus size={18} /></button>
    </div>
  );
}

const STEPS = ["Votre choix", "Groupe et date", "Vos infos"];

/** Options montrées avant « Voir tout ». */
const SHORT = 8;
const TAB: Record<string, string> = { "Activités & Loisirs": "Activités", "Location de Matériels": "Équipements", "Organisation d'Événements": "Événements" };

function toCategories(data: { category: string; name: string }[]): BookingCategory[] {
  const grouped: Record<string, string[]> = {};
  data.forEach((row: { category: string; name: string }) => {
    if (!grouped[row.category]) grouped[row.category] = [];
    grouped[row.category].push(row.name);
  });
  const cats: BookingCategory[] = Object.entries(grouped).map(([title, options]) => ({ title, options }));
  // Keep the canonical order: Activités first, then Location, then Événements
  const order = ["Activités & Loisirs", "Location de Matériels", "Organisation d'Événements"];
  cats.sort((a, b) => {
    const ai = order.indexOf(a.title);
    const bi = order.indexOf(b.title);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });
  return cats;
}

export default function Reservation() {
  const { lang, t } = useLang();
  const problem = useDays();
  const [email, setEmail]             = useState("");
  const [emailLeft, setEmailLeft]     = useState(false);
  const [step, setStep]               = useState(0);
  // Partagé avec les boutons « Ajouter » des activités
  const selectedItems = useDay();
  const [people, setPeople]           = useState(20);
  const [itemQuantities, setItemQuantities] = useState<Record<string, number>>({});
  const [date, setDate]               = useState("");
  const [name, setName]               = useState("");
  const [phone, setPhone]             = useState("");
  const { trap, send } = usePublicForm("reservations", "Votre réservation n'a pas pu être envoyée. Merci de réessayer.");
  const [message, setMessage]         = useState("");
  const [bookingCategories, setBookingCategories] = useState<BookingCategory[]>(() => (published("booking_options")?.length ? toCategories(published("booking_options")!) : DEFAULT_BOOKING_CATEGORIES));

  useEffect(() => {
    const fetchBookingOptions = async () => {
      const { data } = await api.from('booking_options').select('category, name').order('category').order('name');
      if (data && data.length > 0) {
        const cats = toCategories(data);
        setBookingCategories(cats);
        declare("options", cats.flatMap((c) => c.options));
      }
    };
    fetchBookingOptions();
  }, []);
  const [sent, setSent]               = useState<Sent | null>(null);
  // Per-event-item location ("où")
  const [eventLocations, setEventLocations]   = useState<Record<string, string>>({});
  // Per-item date ("quand") – shared across activity & rental, per-item for events
  const [itemDates, setItemDates]             = useState<Record<string, string>>({});
  
  const rentalOptions = bookingCategories[1]?.options ?? [];
  const eventOptions = bookingCategories[2]?.options ?? [];

  const allOptions = bookingCategories.flatMap((c) => c.options);
  const isRental = (item: string) => rentalOptions.includes(item) || (isGear(item) && !inDay(allOptions, item));
  const isEvent = (item: string) => eventOptions.includes(item);
  // Le reste vient des activités, qu'elles soient dans le formulaire ou seulement sur le site
  const activities = selectedItems.filter((i) => !isRental(i) && !isEvent(i));
  const others = selectedItems.filter((i) => isRental(i) || isEvent(i));
  const qtyOf = (item: string) => itemQuantities[item] ?? (isRental(item) ? 1 : isEvent(item) ? 10 : people);
  const dateOf = (item: string) => itemDates[item] || date;
  const setQty = (item: string, n: number) => setItemQuantities((prev) => ({ ...prev, [item]: n }));

  // Choix faits plus haut dans la page et absents des options : gardés dans la liste même si on les décoche
  const [seen, setSeen] = useState<string[]>([]);
  useEffect(() => { setSeen((prev) => { const more = selectedItems.filter((i) => !inDay(prev, i)); return more.length ? [...prev, ...more] : prev; }); }, [selectedItems]);
  const extras = seen.filter((i) => !inDay(allOptions, i));

  // Choix faits dans la page : on les montre seuls, le catalogue reste derrière « Ajouter autre chose »
  const [adding, setAdding] = useState(selectedItems.length === 0);
  const inForm = useRef(false);
  useEffect(() => {
    if (!selectedItems.length) inForm.current = false;
    if (!inForm.current) setAdding(!selectedItems.length);
  }, [selectedItems]);
  const pick = (item: string) => { inForm.current = true; toggleDay(item); };
  const [tab, setTab] = useState(0);
  const [full, setFull] = useState(false);
  const category = bookingCategories[Math.min(tab, bookingCategories.length - 1)];
  const visible = category.options.filter((o, i) => full || i < SHORT || inDay(selectedItems, o));
  const picks = adding ? extras : seen.filter((i) => inDay(selectedItems, i) || inDay(extras, i));

  // « Réserver » depuis une activité ou la barre : on passe directement au groupe et à la date
  useEffect(() => {
    const open = () => { setSent(null); setStep((s) => (s === 0 ? 1 : s)); };
    window.addEventListener(BOOK, open);
    return () => window.removeEventListener(BOOK, open);
  }, []);
  // Liste vidée depuis la barre : retour au choix
  useEffect(() => { if (!selectedItems.length && step > 0) setStep(0); }, [selectedItems.length, step]);

  // Une location seule ne prend pas de place ; pour le reste, on compte le plus grand groupe du jour
  const dayProblem = (item: string) => isRental(item) ? null : problem(dateOf(item), qtyOf(item));
  const emailOk = isEmail(email);

  const canNext = [
    selectedItems.length > 0,
    selectedItems.every((i) => dateOf(i) !== "" && !dayProblem(i) && (!isEvent(i) || (eventLocations[i] || "").trim() !== "")),
    name !== "" && phone !== "" && emailOk,
  ];


  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    // Le plus grand groupe, ou le nombre d'articles pour une location seule
    const maxActivityPeople = Math.max(0, ...selectedItems.filter((i) => !isRental(i)).map(qtyOf));
    const totalRentalItems = selectedItems.filter(isRental).reduce((sum, i) => sum + qtyOf(i), 0);

    const dbGroupSize = maxActivityPeople > 0 ? maxActivityPeople : (totalRentalItems > 0 ? totalRentalItems : 1);

    // La date du groupe passe avant celle du matériel
    const primaryDate = dateOf(selectedItems.find((i) => !isRental(i)) ?? selectedItems[0]);

    // Format detailed notes with all contextual info
    const detailsLines = selectedItems.map(item => {
      const isRentalItem = isRental(item);
      const isEventItem  = isEvent(item);
      const qty = qtyOf(item);
      const unitLabel = isRentalItem ? "unités" : isEventItem ? "invités" : "pers.";
      const itemDate = dateOf(item);
      const location = isEventItem ? (eventLocations[item] || "lieu non précisé") : null;
      return [
        `${item} (${qty} ${unitLabel})`,
        itemDate ? `quand : ${itemDate}` : null,
        location  ? `où : ${location}` : null,
      ].filter(Boolean).join(" · ");
    });

    const dbNotes = `Détails : ${detailsLines.join(" | ")}.${message ? ` Message client : ${message}` : ''}${lang === "fr" ? "" : ` Langue du client : ${lang === "ar" ? "arabe" : "anglais"}.`}`;

    const track = newTrack();
    const refusal = await send({
      activity_name: selectedItems.join(', '),
      group_size: dbGroupSize,
      reservation_date: primaryDate,
      contact_name: name,
      contact_phone: phone,
      notes: dbNotes,
      booking_details: { quantities: Object.fromEntries(selectedItems.map((i) => [i, qtyOf(i)])), dates: Object.fromEntries(selectedItems.map((i) => [i, dateOf(i)])),
        locations: Object.fromEntries(selectedItems.filter(isEvent).map((i) => [i, eventLocations[i] || ""])), lang, track,
        ...(maxActivityPeople === 0 ? { rental_only: true } : {}), email: email.trim() },
      status: 'pending'
    });
    
    setIsSubmitting(false);
    
    if (!refusal) {
      setSent({ lines: selectedItems.map((i) => ({ name: i, amount: `${qtyOf(i)} ${unitOf(i)}`, date: dateOf(i) })), phone, email: email.trim(), group: Math.max(0, ...selectedItems.filter((i) => !isRental(i)).map(qtyOf)), track });
      clearDay();
      setStep(0);
      setSeen([]);
      setItemQuantities({});
      setItemDates({});
      setEventLocations({});
      setPeople(20);
      setDate("");
      setMessage("");
    } else {
      alert(t(refusal));
    }
  };

  const goNext = () => {
    if (step < STEPS.length - 1) setStep(step + 1);
    else handleSubmit();
  };

  const unitOf = (item: string) => isRental(item) ? (qtyOf(item) > 1 ? "unités" : "unité") : isEvent(item) ? "invités" : "pers.";
  const frDate = (d: string) => d.split("-").reverse().join("/");
  const comma = lang === "ar" ? "، " : ", ";
  const iso = (s: string) => (lang === "ar" ? ltr(s) : s);

  const option = (opt: string) => {
    const on = inDay(selectedItems, opt);
    return (
      <button key={opt} type="button" className="opt" aria-pressed={on} onClick={() => pick(opt)}>
        {t(opt)}{on && <Check size={18} strokeWidth={3} />}
      </button>
    );
  };

  return (
    <section id="reservation" className="sec book">
      <div className="wrap book-grid">
        <div className="book-side">
          <Tale hour={0.94}>Le soleil se couche. La suite, c'est vous qui l'écrivez.</Tale>
          <h2>{t("Réservez votre journée")}</h2>
          <p>{t("Choisissez vos activités, votre matériel ou votre événement. Nous vous rappelons sous 24h pour confirmer.")}</p>
          <a href="tel:+21656501005" className="book-tel"><bdi dir="ltr">+216 56 501 005</bdi></a>
        </div>

        <div className="panel">
          <div className="zellige" aria-hidden="true" />
          {sent ? (
            <BookingDone sent={sent} onReset={() => setSent(null)} />
          ) : (
            <>
              {trap}
              <ol className="steps">
                {STEPS.map((s, i) => <li key={s} className={i <= step ? "on" : ""} aria-current={i === step ? "step" : undefined}>{t(s)}</li>)}
              </ol>

              {step === 0 && (
                <div className="form">
                  <h3>{t("Que souhaitez-vous réserver ?")}</h3>
                  {picks.length > 0 && (
                    <div role="group" aria-label={t("Vos choix")}>
                      <h4>{t("Vos choix")}</h4>
                      <div className="opts">{picks.map(option)}</div>
                    </div>
                  )}
                  {adding ? (
                    <div>
                      <div className="tabs" role="group" aria-label={t("Options de réservation")}>
                        {bookingCategories.map((c, i) => {
                          const n = c.options.filter((o) => inDay(selectedItems, o)).length;
                          return <button key={c.title} type="button" aria-pressed={c === category} onClick={() => { setTab(i); setFull(false); }}>{t(TAB[c.title] ?? c.title)}{n > 0 && ` (${n})`}</button>;
                        })}
                      </div>
                      <div className="opts">
                        {visible.map(option)}
                        {visible.length < category.options.length && <button type="button" className="opt opt-more" onClick={() => setFull(true)}>{t("Voir tout")}</button>}
                      </div>
                    </div>
                  ) : (
                    <button type="button" className="opt opt-more" onClick={() => { inForm.current = true; setAdding(true); }}><Plus size={20} strokeWidth={3} />{t("Ajouter autre chose")}</button>
                  )}
                </div>
              )}

              {step === 1 && (
                <div className="form">
                  <h3>{t("Combien et quand ?")}</h3>
                  {activities.length > 0 && (
                    <div className="item">
                      <div>
                        <strong>{t(activities.length > 1 ? "Votre groupe, pour toute la journée" : activities[0])}</strong>
                        {activities.length > 1 && <p className="note">{activities.map((i) => t(i)).join(comma)}</p>}
                      </div>
                      <div className="item-fields">
                        <div className="field">
                          <span className="label">{t("Nombre de personnes")}</span>
                          <Quantity value={people} min={1} step={1} unit="pers." label={t("Nombre de personnes")} onChange={setPeople} />
                        </div>
                        <label className="field">
                          <span className="label">{t("Date")}</span>
                          <input className="inp" type="date" min={today()} value={date} onChange={(e) => setDate(e.target.value)} />
                        </label>
                      </div>
                      {problem(date, people) && <p role="alert" className="err">{problem(date, people)}</p>}
                      {activities.length > 1 && (
                        <details className="per-item">
                          <summary>{t("Une date ou un groupe différent pour une activité ?")}</summary>
                          {activities.map((item) => (
                            <div key={item}>
                              <strong>{t(item)}</strong>
                              <Quantity value={qtyOf(item)} min={1} step={1} unit="pers." label={t(item)} onChange={(n) => setQty(item, n)} />
                              <input className="inp" type="date" aria-label={`${t("Date")}, ${t(item)}`} min={today()} value={dateOf(item)} onChange={(e) => setItemDates((prev) => ({ ...prev, [item]: e.target.value }))} />
                              {dayProblem(item) && dayProblem(item) !== problem(date, people) && <p role="alert" className="err">{dayProblem(item)}</p>}
                            </div>
                          ))}
                        </details>
                      )}
                    </div>
                  )}
                  {others.map((item) => (
                    <div key={item} className="item">
                      <div className="item-top">
                        <strong>{t(item)}</strong>
                        <Quantity value={qtyOf(item)} min={isEvent(item) ? 10 : 1} step={isEvent(item) ? 5 : 1} unit={unitOf(item)} label={t(item)} onChange={(n) => setQty(item, n)} />
                      </div>
                      <div className="item-fields">
                        {isEvent(item) && (
                          <label className="field">
                            <span className="label">{t("Lieu")}</span>
                            <input className="inp" type="text" maxLength={200} placeholder={t("Yakoo, salle, entreprise...")} value={eventLocations[item] || ""}
                              onChange={(e) => setEventLocations((prev) => ({ ...prev, [item]: e.target.value }))} />
                          </label>
                        )}
                        <label className="field">
                          <span className="label">{t(isRental(item) ? "Début de location" : "Date")}</span>
                          <input className="inp" type="date" min={today()} value={dateOf(item)}
                            onChange={(e) => { const v = e.target.value; setItemDates((prev) => ({ ...prev, [item]: v })); if (!date) setDate(v); }} />
                        </label>
                      </div>
                      {dayProblem(item) && <p role="alert" className="err">{dayProblem(item)}</p>}
                    </div>
                  ))}
                </div>
              )}

              {step === 2 && (
                <div className="form">
                  <h3>{t("Vos coordonnées")}</h3>
                  <ul className="checks">
                    {selectedItems.map(item => {
                      const itemDate = dateOf(item);
                      const place = isEvent(item) && eventLocations[item];
                      return (
                        <li key={item}>
                          <Check size={20} strokeWidth={3} />
                          {[t(item), t(`${qtyOf(item)} ${unitOf(item)}`), itemDate ? iso(frDate(itemDate)) : t("date à confirmer"), place].filter(Boolean).join(comma)}
                        </li>
                      );
                    })}
                  </ul>
                  <div className="field">
                    <label htmlFor="res-name">{t("Nom complet")}</label>
                    <input id="res-name" className="inp" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="res-phone">{t("Téléphone")}</label>
                    <input id="res-phone" className="inp" type="tel" autoComplete="tel" placeholder="+216 XX XXX XXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor="res-email">{t("Email")}</label>
                    <input id="res-email" className="inp" type="email" autoComplete="email" maxLength={254} required aria-invalid={!!email.trim() && !emailOk} value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => setEmailLeft(true)} />
                    {emailLeft && email.trim() && !emailOk ? <span role="alert" className="err">{t("Indiquez une adresse email valide, par exemple nom@exemple.com.")}</span> : <span className="note">{t("Pour recevoir la confirmation, ou être prévenu en cas d'annulation.")}</span>}
                  </div>
                  <div className="field">
                    <label htmlFor="res-msg">{t("Message (optionnel)")}</label>
                    <textarea id="res-msg" className="inp" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
                  </div>
                  <PrivacyNote />
                </div>
              )}

              <div className="book-nav">
                {step > 0 && <button type="button" className="btn btn-line" onClick={() => setStep(step - 1)}>{t("Retour")}</button>}
                <button type="button" className="btn btn-navy" disabled={!canNext[step] || isSubmitting} onClick={goNext}>
                  {t(isSubmitting ? "Envoi en cours..." : step < STEPS.length - 1 ? "Étape suivante" : "Envoyer la demande")}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
