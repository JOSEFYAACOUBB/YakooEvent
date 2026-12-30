import { newTrack } from "../../lib/tracking";
import TrackLink from "./TrackLink";
import { useContext, useEffect, useState } from "react";
import { Check, Minus } from "lucide-react";
import { api } from "../../lib/api";
import { published } from "../../lib/snapshot";
import { isEmail, usePublicForm } from "../../lib/forms";
import { Reveal, Summit } from "./scenery";
import { track } from "../../lib/track";
import { PrivacyNote } from "./PrivacyNote";
import { ContentContext, Modal, today, useLang } from "./shared";
import { useDays } from "./useDays";
import { Tale } from "./Tale";

const PACKS_DATA = [
  {
    tier: "SILVER",
    tagline: "L'essentiel pour s'amuser",
    gamesCount: 3,
    badge: null,
    features: [
      { label: "3 jeux de team building", included: true },
      { label: "Accrobranche", included: true },
      { label: "Tyrolienne", included: true },
      { label: "Déjeuner inclus", included: false },
      { label: "Photographe", included: false },
      { label: "Animateur dédié", included: false },
    ],
  },
  {
    tier: "GOLD",
    tagline: "L'expérience complète",
    gamesCount: 5,
    badge: "POPULAIRE",
    features: [
      { label: "5 jeux de team building", included: true },
      { label: "Accrobranche", included: true },
      { label: "Tyrolienne", included: true },
      { label: "Déjeuner inclus", included: true },
      { label: "Photographe", included: true },
      { label: "Animateur dédié", included: false },
    ],
  },
  {
    tier: "PLATINUM",
    tagline: "Le pack premium tout inclus",
    gamesCount: 8,
    badge: "PREMIUM",
    features: [
      { label: "8 jeux de team building", included: true },
      { label: "Accrobranche", included: true },
      { label: "Tyrolienne", included: true },
      { label: "Déjeuner inclus", included: true },
      { label: "Photographe", included: true },
      { label: "Animateur dédié", included: true },
    ],
  },
];

/** Réglé dans l'admin (Packs & Tarifs) : prix par personne, par groupe, sans précision, ou caché. */
function Price({ value }: { value?: number }) {
  const { t } = useLang();
  const unit = useContext(ContentContext)["pack_price_unit"];
  if (!value || unit === "hidden") return <p className="pack-price"><strong>{t("Prix sur demande")}</strong></p>;
  return (
    <p className="pack-price">
      <small>{t("À partir de")}</small> <strong><bdi>{value} {t("TND")}</bdi></strong>
      {(unit === "person" || unit === "group") && <small> {t(unit === "person" ? "par personne" : "par groupe")}</small>}
    </p>
  );
}

const toPack = (p: any) => {
  return {
  tier: p.tier.toUpperCase(),
  tagline: p.tagline,
  price: p.price,
  gamesCount: p.games_count || 0,
          description: p.description,
  badge: p.badge || null,
  features: Array.isArray(p.features) ? p.features : []
  };
};

export default function Packs() {
  const { lang, t } = useLang();
  const problem = useDays();
  const [email, setEmail] = useState("");
  const [packsData, setPacksData] = useState<any[]>(() => (published("packs") ?? []).map(toPack));
  const [selectedPack, setSelectedPack] = useState<any | null>(null);
  const [modalOpen, setModalOpen]       = useState(false);
  
  const [name, setName]                 = useState("");
  const [phone, setPhone]               = useState("");
  const { trap, send } = usePublicForm("reservations", "Votre réservation n'a pas pu être envoyée. Merci de réessayer.");
  const [date, setDate]                 = useState("");
  const [people, setPeople]             = useState(10);
  const [message, setMessage]           = useState("");
  const [submitting, setSubmitting]     = useState(false);
  const [success, setSuccess]           = useState(false);
  const [sentTrack, setSentTrack] = useState("");

  useEffect(() => {
    const fetchPacks = async () => {
      const { data } = await api.from('packs').select('*').order('price', { ascending: true });
      if (data && data.length > 0) {
        const mappedPacks = data.map(toPack);
        setPacksData(mappedPacks);
      } else {
        setPacksData(PACKS_DATA);
      }
    };
    fetchPacks();
  }, []);

  const handleOpenModal = (pack: any) => {
    track("pack", pack.tier);
    setSelectedPack(pack);
    setModalOpen(true);
    setSuccess(false);
    setName("");
    setPhone("");
    setDate("");
    setMessage("");
  };

  const handleBookPack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone || !date) {
      alert(t("Veuillez remplir tous les champs obligatoires."));
      return;
    }

    if (!isEmail(email)) { alert(t("Indiquez une adresse email valide, par exemple nom@exemple.com.")); return; }

    const full = problem(date, people);
    if (full) { alert(full); return; }

    setSubmitting(true);
    const dbNotes = `Réservation de Pack : ${selectedPack.tier} (${selectedPack.tagline}). Activités incluses: ${selectedPack.description || "—"}.${message ? ` Message client : ${message}` : ""}${lang === "fr" ? "" : ` Langue du client : ${lang === "ar" ? "arabe" : "anglais"}.`}`;
    
    const track = newTrack();
    const refusal = await send({
      activity_name: `Pack ${selectedPack.tier}`,
      group_size: people,
      reservation_date: date,
      contact_name: name,
      contact_phone: phone,
      notes: dbNotes,
      booking_details: { pack: selectedPack.tier, activities: selectedPack.description, lang, track, email: email.trim() },
      status: 'pending'
    });

    setSubmitting(false);
    if (!refusal) {
      setSentTrack(track);
      setSuccess(true);
    } else {
      alert(t(refusal));
    }
  };

  return (
    <section id="packs" className="sec bg-paper">
      <div className="wrap">
        <div className="sec-head">
          <Tale hour={0.7}>L'après-midi, on prend de la hauteur. Jusqu'où montez-vous ?</Tale>
          <h2>{t("Choisissez votre pack")}</h2>
        </div>

        <div className="packs" tabIndex={0} role="group" aria-label={t("Packs")}>
          {packsData.map((pack, i) => {
            const gold = pack.tier === "GOLD";
            return (
              <Reveal as="article" key={pack.tier} delay={i * 120} className={`pack is-${pack.tier.toLowerCase()}`}>
                <Summit level={i} />
                <div className="pack-top">
                  <h3>{t(pack.tier)}</h3>
                  {pack.badge && <span className="pack-badge">{t(pack.badge.toLowerCase())}</span>}
                </div>
                <Price value={Number(pack.price)} />
                <p>{t(pack.tagline || "")}</p>
                <p className="pack-count">{t(pack.gamesCount > 0 ? `${pack.gamesCount} activités incluses` : "Activités incluses")}</p>
                {pack.description && <p>{pack.description.split(" + ").map((d: string) => t(d)).join(lang === "ar" ? "، " : ", ")}</p>}
                <ul>
                  {pack.features.map((f: any) => (
                    <li key={f.label} className={f.included ? "" : "no"}>
                      {f.included ? <Check size={20} strokeWidth={3} aria-label={t("Inclus")} /> : <Minus size={20} aria-label={t("Non inclus")} />}
                      {t(f.label)}
                    </li>
                  ))}
                </ul>
                <button type="button" onClick={() => handleOpenModal(pack)} className={`btn btn-full ${pack.tier === "PLATINUM" ? "btn-amber" : gold ? "btn-navy" : "btn-line"}`}>
                  {t("Réserver ce pack")}
                </button>
              </Reveal>
            );
          })}
        </div>
      </div>

      {modalOpen && selectedPack && (
        <Modal label={t("Réserver le pack {x}", { x: t(selectedPack.tier) })} onClose={() => setModalOpen(false)}>
          {success ? (
            <div className="done">
              <h2>{t("Demande envoyée")}</h2>
              <p>{t("Votre demande pour le pack {x} a bien été transmise à notre équipe.", { x: t(selectedPack.tier) })}</p>
              <TrackLink track={sentTrack} />
              <button type="button" className="btn btn-line" onClick={() => setModalOpen(false)}>{t("Fermer")}</button>
            </div>
          ) : (
            <form onSubmit={handleBookPack} className="form">
              {trap}
              <div>
                <h2>{t("Pack {x}", { x: t(selectedPack.tier) })}</h2>
                <p className="soft">{t(selectedPack.tagline || "")}</p>
              </div>
              <div className="field">
                <label htmlFor="pack-name">{t("Nom complet")}</label>
                <input id="pack-name" className="inp" type="text" autoComplete="name" required value={name} onChange={e => setName(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="pack-phone">{t("Téléphone")}</label>
                <input id="pack-phone" className="inp" type="tel" autoComplete="tel" required placeholder="+216 XX XXX XXX" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="pack-email">{t("Email")}</label>
                <input id="pack-email" className="inp" type="email" autoComplete="email" maxLength={254} required value={email} onChange={e => setEmail(e.target.value)} />
                <span className="note">{t("Pour recevoir la confirmation, ou être prévenu en cas d'annulation.")}</span>
              </div>
              <div className="form-2">
                <div className="field">
                  <label htmlFor="pack-people">{t("Personnes")}</label>
                  <input id="pack-people" className="inp" type="number" required min={1} max={10000} value={people || ""} onChange={e => setPeople(Number(e.target.value))} />
                </div>
                <div className="field">
                  <label htmlFor="pack-date">{t("Date souhaitée")}</label>
                  <input id="pack-date" className="inp" type="date" required min={today()} value={date} onChange={e => setDate(e.target.value)} />
                </div>
              </div>
              {problem(date, people) && <p role="alert" className="err">{problem(date, people)}</p>}
              <div className="field">
                <label htmlFor="pack-msg">{t("Message (optionnel)")}</label>
                <textarea id="pack-msg" className="inp" rows={2} value={message} onChange={e => setMessage(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-amber btn-full" disabled={submitting}>
                {t(submitting ? "Envoi en cours..." : "Envoyer la demande")}
              </button>
              <PrivacyNote />
            </form>
          )}
        </Modal>
      )}
    </section>
  );
}
