import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { ltr } from "../../lib/i18n";
import { type Booking, isTrack, readBooking, saveTrack, savedTrack } from "../../lib/tracking";
import { waUrl } from "../../lib/whatsapp";
import { SummitPath } from "./PrepareArt";
import Shell from "./Shell";
import { WhatsAppIcon } from "./WhatsApp";
import { useContent, useLang } from "./shared";

const LOCALE = { fr: "fr-FR", en: "en-GB", ar: "ar-TN" };
const fromUrl = () => { const h = window.location.hash.slice(1).toLowerCase(); return isTrack(h) ? h : ""; };
/** Jour en Tunisie, où que soit le visiteur. */
const tunisToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(new Date());

function Body() {
  const { lang, t, to } = useLang();
  const text = useContent();
  const [track, setTrack] = useState(() => fromUrl() || savedTrack());
  const [state, setState] = useState<"loading" | "failed" | "ready">("loading");
  const [booking, setBooking] = useState<Booking | null>(null);

  useEffect(() => {
    const onHash = () => { const next = fromUrl(); if (next) setTrack(next); };
    window.addEventListener("hashchange", onHash);
    // Lien privé : il ne doit pas apparaître dans Google
    const meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const before = meta?.content ?? "";
    if (meta) meta.content = "noindex, nofollow";
    return () => { window.removeEventListener("hashchange", onHash); if (meta) meta.content = before; };
  }, []);

  useEffect(() => {
    if (!track) { setBooking(null); setState("ready"); return; }
    let on = true;
    setState("loading"); setBooking(null);
    const load = () => readBooking(track).then((b) => {
      if (!on) return;
      setBooking(b); setState("ready");
      if (b) saveTrack(track);
    }, () => { if (on) setState((s) => (s === "ready" ? s : "failed")); });
    load();
    // La page suit la réponse de l'équipe sans qu'on la recharge
    const refresh = () => { if (document.visibilityState === "visible") load(); };
    const timer = window.setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => { on = false; window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [track]);

  const phone = text("footer_phone");
  const ask = (
    <a className="btn btn-line" href={waUrl(phone, t("Bonjour Yakoo Events, j'ai une question sur ma réservation."))} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={22} />{t("Écrivez-nous sur WhatsApp")}</a>
  );
  const call = <a className="btn btn-line" href={`tel:${phone.replace(/\s+/g, "")}`}>{t("Appeler")} <bdi dir="ltr">{phone}</bdi></a>;

  if (state === "loading") return <section className="sec bg-paper track"><div className="wrap"><h1>{t("Votre réservation")}</h1><p role="status">{t("Chargement...")}</p></div></section>;
  if (!booking) return (
    <section className="sec bg-paper track">
      <div className="wrap">
        <h1>{t(state === "failed" ? "Suivi indisponible" : track ? "Réservation introuvable" : "Votre réservation")}</h1>
        <p className="lead">{t(state === "failed" ? "Le suivi ne répond pas pour le moment. Réessayez plus tard, ou contactez-nous."
          : track ? "Ce lien ne correspond à aucune réservation. Vérifiez qu'il est complet, ou contactez-nous."
          : "Ouvrez le lien privé reçu à la fin de votre demande, ou dans l'email de confirmation.")}</p>
        <div className="track-actions">{ask}{call}<a className="btn btn-amber" href={to("/#reservation")}>{t("Réserver")}</a></div>
      </div>
    </section>
  );

  const { status, day, arrival, people, activity } = booking;
  const past = day < tunisToday();
  const long = new Date(`${day}T12:00:00`).toLocaleDateString(LOCALE[lang], { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const cancelled = status === "cancelled", confirmed = status === "confirmed" || status === "completed";
  const [title, note] = cancelled ? ["Réservation annulée", "Elle n'est plus prévue. Une question, ou une autre date ? Contactez-nous."]
    : confirmed && past ? ["Merci d'être venus !", "Racontez votre journée : votre avis aide les prochains groupes."]
    : confirmed ? ["C'est confirmé !", "Tout est prêt de notre côté. Il ne vous reste qu'à faire le sac."]
    : past ? ["Date passée", "Cette demande n'a pas été confirmée. Contactez-nous pour choisir une autre date."]
    : ["En attente de confirmation", "Nous vérifions la date et le programme, puis nous vous contactons sous 24h."];
  const steps = ["Demande reçue", "Vérification en cours", "Confirmée"];
  const at = confirmed ? 3 : 2;
  return (
    <section className="sec bg-paper track">
      <div className="wrap track-grid">
        <div>
          <div role="status"><h1>{t(title)}</h1><p className="lead">{t(note)}</p></div>
          {!cancelled && !(past && !confirmed) && (
            <ol className="steps">{steps.map((s, i) => <li key={s} className={i < at ? "on" : ""} aria-current={i === at - 1 ? "step" : undefined}>{t(s)}</li>)}</ol>
          )}
          <SummitPath stage={cancelled ? 0 : confirmed ? 2 : 1} />
        </div>
        <div className="track-card">
          <dl>
            <div><dt>{t("Date")}</dt><dd className="big">{long}</dd></div>
            {arrival && !cancelled && <div><dt>{t("Heure d'arrivée")}</dt><dd className="big">{lang === "ar" ? ltr(arrival) : arrival}</dd></div>}
            {!!people && <div><dt>{t("Personnes")}</dt><dd className="big">{people}</dd></div>}
            <div><dt>{t("Au programme")}</dt><dd>{activity.split(", ").filter(Boolean).map((a) => t(a)).join(lang === "ar" ? "، " : ", ")}</dd></div>
            <div><dt>{t("Adresse")}</dt><dd>{text("footer_address")}</dd></div>
          </dl>
          <div className="track-actions">
            {confirmed && past ? <a className="btn btn-amber" href={to("/?avis=1#avis")}>{t("Laisser un avis")}</a>
              : cancelled || past ? <a className="btn btn-amber" href={to("/#reservation")}>{t("Nouvelle réservation")}</a>
              : <>
                  <a className="btn btn-amber" href={to("/preparer")}>{t("Préparer ma journée")}</a>
                  <a className="btn btn-navy" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text("footer_address"))}`} target="_blank" rel="noopener noreferrer"><MapPin size={20} />{t("Voir l'itinéraire")}</a>
                </>}
            {ask}{call}
          </div>
          <p className="soft">{t("Ce lien est privé : ne le partagez qu'avec votre groupe. La page se met à jour toute seule.")}</p>
          <button type="button" className="day-clear" onClick={() => { saveTrack(""); history.replaceState(null, "", window.location.pathname + window.location.search); setTrack(""); }}>{t("Oublier sur cet appareil")}</button>
        </div>
      </div>
    </section>
  );
}

export default function TrackPage() {
  return <Shell path="/suivi" page="Suivi" title="Votre réservation" whatsapp="Bonjour Yakoo Events, j'ai une question sur ma réservation."><Body /></Shell>;
}
