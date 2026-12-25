import { useEffect, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { supabase } from "../../supabaseClient";
import { usePublicForm } from "../../lib/forms";
import { Rider } from "./scenery";
import { ltr } from "../../lib/i18n";
import { today, useLang } from "./shared";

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

const STEPS = ["Votre choix", "Groupe et date", "Vos infos"];

export default function Reservation() {
  const { lang, t } = useLang();
  const [step, setStep]               = useState(0);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [itemQuantities, setItemQuantities] = useState<Record<string, number>>({});
  const [date, setDate]               = useState("");
  const [name, setName]               = useState("");
  const [phone, setPhone]             = useState("");
  const { trap, send } = usePublicForm("reservations", "Votre réservation n'a pas pu être envoyée. Merci de réessayer.");
  const [message, setMessage]         = useState("");
  const [bookingCategories, setBookingCategories] = useState<BookingCategory[]>(DEFAULT_BOOKING_CATEGORIES);

  useEffect(() => {
    const fetchBookingOptions = async () => {
      const { data } = await supabase.from('booking_options').select('category, name').order('category').order('name');
      if (data && data.length > 0) {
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
        setBookingCategories(cats);
      }
    };
    fetchBookingOptions();
  }, []);
  const [submitted, setSubmitted]     = useState(false);
  // Per-event-item location ("où")
  const [eventLocations, setEventLocations]   = useState<Record<string, string>>({});
  // Per-item date ("quand") – shared across activity & rental, per-item for events
  const [itemDates, setItemDates]             = useState<Record<string, string>>({});
  
  // Step 1 pagination: 3 elements per sub-page
  const [activeSubPage, setActiveSubPage]     = useState(0);
  const itemsPerPage = 3;
  const totalSubPages = Math.ceil(selectedItems.length / itemsPerPage);
  const currentSubPageItems = selectedItems.slice(activeSubPage * itemsPerPage, (activeSubPage + 1) * itemsPerPage);


  const rentalOptions = bookingCategories[1]?.options ?? [];
  const eventOptions = bookingCategories[2]?.options ?? [];

  useEffect(() => {
    setItemQuantities(prev => {
      const next = { ...prev };
      selectedItems.forEach(item => {
        if (next[item] === undefined) {
          const isRentalItem = rentalOptions.includes(item);
          const isEventItem = eventOptions.includes(item);
          next[item] = isRentalItem ? 1 : (isEventItem ? 10 : 20);
        }
      });
      Object.keys(next).forEach(key => {
        if (!selectedItems.includes(key)) {
          delete next[key];
        }
      });
      return next;
    });
  }, [selectedItems, bookingCategories]);

  const updateQty = (item: string, delta: number) => {
    setItemQuantities(prev => {
      const isRentalItem = rentalOptions.includes(item);
      const isEventItem = eventOptions.includes(item);
      const minVal = isRentalItem ? 1 : (isEventItem ? 10 : 1);
      const currentVal = prev[item] || 0;
      const nextVal = Math.max(minVal, currentVal + delta);
      return { ...prev, [item]: nextVal };
    });
  };

  const canNext = [
    selectedItems.length > 0,
    // Step 1: all items on the current subpage must have a date; event items on current subpage must have location
    currentSubPageItems.every(item => (itemDates[item] || date) !== "") &&
    currentSubPageItems.filter(i => eventOptions.includes(i)).every(i => (eventLocations[i] || "").trim() !== ""),
    name !== "" && phone !== "",
  ];


  const toggleItem = (opt: string) => {
    setSelectedItems(prev =>
      prev.includes(opt) ? prev.filter(x => x !== opt) : [...prev, opt]
    );
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    // Compute group size: max activity/event participants, or sum of rental items, or 1
    const activityOptions = bookingCategories[0]?.options ?? [];
    const maxActivityPeople = selectedItems
      .filter(item => activityOptions.includes(item) || eventOptions.includes(item))
      .reduce((max, item) => Math.max(max, itemQuantities[item] || 0), 0);

    const totalRentalItems = selectedItems
      .filter(item => rentalOptions.includes(item))
      .reduce((sum, item) => sum + (itemQuantities[item] || 0), 0);

    const dbGroupSize = maxActivityPeople > 0 ? maxActivityPeople : (totalRentalItems > 0 ? totalRentalItems : 1);

    // Prefer first specific item date; fall back to global date
    const primaryDate = selectedItems.map(i => itemDates[i]).find(d => d) || date;

    // Format detailed notes with all contextual info
    const detailsLines = selectedItems.map(item => {
      const isRentalItem = rentalOptions.includes(item);
      const isEventItem  = eventOptions.includes(item);
      const qty = itemQuantities[item] || 1;
      const unitLabel = isRentalItem ? "unités" : isEventItem ? "invités" : "pers.";
      const itemDate = itemDates[item] || date;
      const location = isEventItem ? (eventLocations[item] || "lieu non précisé") : null;
      return [
        `${item} (${qty} ${unitLabel})`,
        itemDate ? `quand : ${itemDate}` : null,
        location  ? `où : ${location}` : null,
      ].filter(Boolean).join(" · ");
    });

    const dbNotes = `Détails : ${detailsLines.join(" | ")}.${message ? ` Message client : ${message}` : ''}${lang === "fr" ? "" : ` Langue du client : ${lang === "ar" ? "arabe" : "anglais"}.`}`;

    const refusal = await send({
      activity_name: selectedItems.join(', '),
      group_size: dbGroupSize,
      reservation_date: primaryDate,
      contact_name: name,
      contact_phone: phone,
      notes: dbNotes,
      booking_details: { quantities: itemQuantities, dates: itemDates, locations: eventLocations },
      status: 'pending'
    });
    
    setIsSubmitting(false);
    
    if (!refusal) {
      setSubmitted(true);
    } else {
      alert(t(refusal));
    }
  };

  const reset = () => {
    setSubmitted(false);
    setStep(0);
    setActiveSubPage(0);
    setSelectedItems([]);
    setItemQuantities({});
    setItemDates({});
    setEventLocations({});
    setDate("");
    setName("");
    setPhone("");
    setMessage("");
  };

  const goBack = () => {
    if (step === 1 && activeSubPage > 0) {
      setActiveSubPage(prev => prev - 1);
      return;
    }
    if (step === 2) setActiveSubPage(totalSubPages - 1);
    setStep(step - 1);
  };

  const moreItems = step === 1 && activeSubPage < totalSubPages - 1;
  const goNext = () => {
    if (moreItems) {
      setActiveSubPage(prev => prev + 1);
      return;
    }
    if (step === 0) setActiveSubPage(0);
    if (step < STEPS.length - 1) setStep(step + 1);
    else handleSubmit();
  };

  const unitOf = (item: string) => rentalOptions.includes(item) ? (itemQuantities[item] > 1 ? "unités" : "unité") : eventOptions.includes(item) ? "invités" : "pers.";
  const frDate = (d: string) => d.split("-").reverse().join("/");
  const comma = lang === "ar" ? "، " : ", ";
  const iso = (s: string) => (lang === "ar" ? ltr(s) : s);

  return (
    <section id="reservation" className="sec book">
      <div className="wrap book-grid">
        <div className="book-side">
          <h2>{t("Réservez votre journée")}</h2>
          <p>{t("Choisissez vos activités, votre matériel ou votre événement. Nous vous rappelons sous 24h pour confirmer.")}</p>
          <a href="tel:+21656501005" className="book-tel"><bdi dir="ltr">+216 56 501 005</bdi></a>
        </div>

        <div className="panel">
          <div className="zellige" aria-hidden="true" />
          {submitted ? (
            <div className="done" role="status">
              <div className="done-ride" aria-hidden="true"><div><Rider /></div></div>
              <h3 style={{ fontSize: "1.75rem" }}>{t("Demande envoyée")}</h3>
              <p>{t("Votre demande pour {x} a bien été enregistrée.", { x: selectedItems.map((i) => t(i)).join(comma) })}</p>
              <p>{t("Nous vous contacterons sous 24h au {x}.", { x: iso(phone) })}</p>
              <button type="button" className="btn btn-navy" onClick={reset}>{t("Nouvelle réservation")}</button>
            </div>
          ) : (
            <>
              {trap}
              <ol className="steps">
                {STEPS.map((s, i) => <li key={s} className={i <= step ? "on" : ""} aria-current={i === step ? "step" : undefined}>{t(s)}</li>)}
              </ol>

              {step === 0 && (
                <div className="form">
                  <h3>{t("Que souhaitez-vous réserver ?")}</h3>
                  <div className="opts" tabIndex={0} role="group" aria-label={t("Options de réservation")}>
                    {bookingCategories.map((cat) => (
                      <div key={cat.title}>
                        <h4>{t(cat.title)}</h4>
                        <div className="opts-grid">
                          {cat.options.map((opt) => {
                            const on = selectedItems.includes(opt);
                            return (
                              <button key={opt} type="button" className="opt" aria-pressed={on} onClick={() => toggleItem(opt)}>
                                {t(opt)}{on && <Check size={20} strokeWidth={3} />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="form">
                  <h3>{t("Combien et quand ?")}</h3>
                  {currentSubPageItems.map((item) => {
                    const isRentalItem = rentalOptions.includes(item);
                    const isEventItem = eventOptions.includes(item);
                    const delta = isEventItem ? 5 : 1;
                    return (
                      <div key={item} className="item">
                        <div className="item-top">
                          <strong>{t(item)}</strong>
                          <div className="qty">
                            <button type="button" onClick={() => updateQty(item, -delta)} aria-label={`${t("Moins")}, ${t(item)}`}><Minus size={18} /></button>
                            <output>{t(`${itemQuantities[item] ?? 1} ${unitOf(item)}`)}</output>
                            <button type="button" onClick={() => updateQty(item, delta)} aria-label={`${t("Plus")}, ${t(item)}`}><Plus size={18} /></button>
                          </div>
                        </div>
                        <div className="item-fields">
                          {isEventItem && (
                            <label className="field">
                              <span className="label">{t("Lieu")}</span>
                              <input
                                className="inp"
                                type="text"
                                placeholder={t("Yakoo, salle, entreprise...")}
                                value={eventLocations[item] || ""}
                                onChange={e => setEventLocations(prev => ({ ...prev, [item]: e.target.value }))}
                              />
                            </label>
                          )}
                          <label className="field">
                            <span className="label">{t(isRentalItem ? "Début de location" : "Date")}</span>
                            <input
                              className="inp"
                              type="date"
                              min={today()}
                              value={itemDates[item] || ""}
                              onChange={e => {
                                const val = e.target.value;
                                setItemDates(prev => ({ ...prev, [item]: val }));
                                setDate(val);
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {step === 2 && (
                <div className="form">
                  <h3>{t("Vos coordonnées")}</h3>
                  <ul className="checks">
                    {selectedItems.map(item => {
                      const itemDate = itemDates[item] || date;
                      const place = eventOptions.includes(item) && eventLocations[item];
                      return (
                        <li key={item}>
                          <Check size={20} strokeWidth={3} />
                          {[t(item), t(`${itemQuantities[item] || 1} ${unitOf(item)}`), itemDate ? iso(frDate(itemDate)) : t("date à confirmer"), place].filter(Boolean).join(comma)}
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
                    <label htmlFor="res-msg">{t("Message (optionnel)")}</label>
                    <textarea id="res-msg" className="inp" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
                  </div>
                </div>
              )}

              <div className="book-nav">
                {step > 0 && <button type="button" className="btn btn-line" onClick={goBack}>{t("Retour")}</button>}
                <button type="button" className="btn btn-navy" disabled={!canNext[step] || isSubmitting} onClick={goNext}>
                  {t(isSubmitting ? "Envoi en cours..." : moreItems ? `Continuer (${activeSubPage + 2} sur ${totalSubPages})` : step < STEPS.length - 1 ? "Étape suivante" : "Envoyer la demande")}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
