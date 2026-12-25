import { useEffect, useState } from "react";
import { Check, Minus } from "lucide-react";
import { supabase } from "../../supabaseClient";
import { usePublicForm } from "../../lib/forms";
import { Reveal, Summit } from "./scenery";
import { Modal, today, useLang } from "./shared";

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

export default function Packs() {
  const { lang, t } = useLang();
  const [packsData, setPacksData] = useState<any[]>([]);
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

  useEffect(() => {
    const fetchPacks = async () => {
      const { data } = await supabase.from('packs').select('*').order('price', { ascending: true });
      if (data && data.length > 0) {
        const mappedPacks = data.map(p => {
          return {
            tier: p.tier.toUpperCase(),
            tagline: p.tagline,
            price: p.price,
            gamesCount: p.games_count || 0,
                    description: p.description,
            badge: p.badge || null,
            features: Array.isArray(p.features) ? p.features : []
          };
        });
        setPacksData(mappedPacks);
      } else {
        setPacksData(PACKS_DATA);
      }
    };
    fetchPacks();
  }, []);

  const handleOpenModal = (pack: any) => {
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

    setSubmitting(true);
    const dbNotes = `Réservation de Pack : ${selectedPack.tier} (${selectedPack.tagline}). Activités incluses: ${selectedPack.description || "—"}.${message ? ` Message client : ${message}` : ""}${lang === "fr" ? "" : ` Langue du client : ${lang === "ar" ? "arabe" : "anglais"}.`}`;
    
    const refusal = await send({
      activity_name: `Pack ${selectedPack.tier}`,
      group_size: people,
      reservation_date: date,
      contact_name: name,
      contact_phone: phone,
      notes: dbNotes,
      booking_details: { pack: selectedPack.tier, activities: selectedPack.description },
      status: 'pending'
    });

    setSubmitting(false);
    if (!refusal) {
      setSuccess(true);
    } else {
      alert(t(refusal));
    }
  };

  return (
    <section id="packs" className="sec bg-paper">
      <div className="wrap">
        <div className="sec-head">
          <h2>{t("Choisissez votre pack")}</h2>
        </div>

        <div className="packs">
          {packsData.map((pack, i) => {
            const gold = pack.tier === "GOLD";
            return (
              <Reveal as="article" key={pack.tier} delay={i * 120} className={`pack is-${pack.tier.toLowerCase()}`}>
                <Summit level={i} />
                <div className="pack-top">
                  <h3>{t(pack.tier)}</h3>
                  {pack.badge && <span className="pack-badge">{t(pack.badge.toLowerCase())}</span>}
                </div>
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
              <button type="button" className="btn btn-navy" onClick={() => setModalOpen(false)}>{t("Fermer")}</button>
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
              <div className="field">
                <label htmlFor="pack-msg">{t("Message (optionnel)")}</label>
                <textarea id="pack-msg" className="inp" rows={2} value={message} onChange={e => setMessage(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-amber btn-full" disabled={submitting}>
                {t(submitting ? "Envoi en cours..." : "Envoyer la demande")}
              </button>
            </form>
          )}
        </Modal>
      )}
    </section>
  );
}
