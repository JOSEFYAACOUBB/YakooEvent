import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { api } from "../../lib/api";
import { published } from "../../lib/snapshot";
import { usePublicForm } from "../../lib/forms";
import { Modal, useLang } from "./shared";

const ACTIVITIES = ["Accrobranche", "Kayak", "Paintball", "Tyrolienne", "Tir à l'arc", "Team Building", "Séminaire", "Animation", "Autre"];
const MIN_LENGTH = 20;

function Stars({ value }: { value: number }) {
  const { t } = useLang();
  return (
    <div className="stars" role="img" aria-label={t(`${value} sur 5`)}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} fill={n <= value ? "currentColor" : "none"} />)}
    </div>
  );
}

function ReviewModal({ onClose }: { onClose: () => void }) {
  const { t } = useLang();
  const [name, setName] = useState("");
  const [activity, setActivity] = useState("");
  const [stars, setStars] = useState(0);
  const [review, setReview] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const { trap, send } = usePublicForm("reviews", "Votre avis n'a pas pu être envoyé. Merci de réessayer.");
  const [done, setDone] = useState(false);

  const canSubmit = !sending && name.trim() !== "" && stars > 0 && review.trim().length >= MIN_LENGTH;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSending(true);
    setFailed(null);
    const refusal = await send({
      name,
      job: activity || 'Client',
      review,
      rating: stars,
      status: 'En attente',
      date: new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })
    });
    setSending(false);
    if (refusal) setFailed(refusal);
    else setDone(true);
  };

  return (
    <Modal label={t("Laisser un avis")} onClose={onClose}>
      {done ? (
        <div className="done">
          <h2>{t("Merci {x}", { x: name })}</h2>
          <p>{t("Votre avis a bien été reçu. Il sera publié après validation par notre équipe.")}</p>
          <button type="button" className="btn btn-navy" onClick={onClose}>{t("Fermer")}</button>
        </div>
      ) : (
        <form className="form" onSubmit={submit}>
          {trap}
          <h2>{t("Laisser un avis")}</h2>
          <div className="field">
            <span className="label">{t("Votre note")}</span>
            <div className="stars">
              {[1, 2, 3, 4, 5].map((n) => (
                <button type="button" key={n} onClick={() => setStars(n)} aria-label={t(`${n} sur 5`)} aria-pressed={stars === n} style={{ width: 44, height: 44, display: "grid", placeItems: "center" }}>
                  <Star style={{ width: 32, height: 32 }} fill={n <= stars ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <label htmlFor="r-name">{t("Votre nom")}</label>
            <input id="r-name" className="inp" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="r-act">{t("Activité pratiquée")}</label>
            <select id="r-act" className="inp" value={activity} onChange={(e) => setActivity(e.target.value)}>
              <option value="">{t("Sélectionner une activité")}</option>
              {ACTIVITIES.map((o) => <option key={o} value={o}>{t(o)}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="r-text">{t("Votre avis")}</label>
            <textarea id="r-text" className="inp" rows={4} value={review} onChange={(e) => setReview(e.target.value)} aria-describedby="r-help" />
            <span id="r-help" className="soft" style={{ fontSize: ".9375rem" }}>{t(`${MIN_LENGTH} caractères minimum (${review.trim().length} pour l'instant)`)}</span>
          </div>
          {failed && <p role="alert" className="err">{t(failed)}</p>}
          <button type="submit" className="btn btn-amber btn-full" disabled={!canSubmit}>{t(sending ? "Envoi en cours..." : "Envoyer mon avis")}</button>
        </form>
      )}
    </Modal>
  );
}

export default function Testimonials() {
  const { lang, t } = useLang();
  // Le lien de l'email « Merci » ouvre directement le formulaire
  const [reviewOpen, setReviewOpen] = useState(() => new URLSearchParams(window.location.search).has("avis"));
  const [reviews, setReviews] = useState<any[]>(published("reviews") ?? []);

  useEffect(() => {
    const fetchReviews = async () => {
      const { data } = await api.from('reviews').select('*').eq('status', 'Publié');
      if (data) setReviews(data);
    };
    fetchReviews();
  }, []);

  // Uniquement de vrais avis publiés ; rien n'est inventé s'il n'y en a pas
  const average = reviews.length
    ? (reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1).replace(".", lang === "en" ? "." : ",")
    : "";

  return (
    <section id="avis" className="sec bg-white">
      <div className="wrap">
        <div className="revs-head">
          <div>
            <h2>{t(reviews.length ? "Ce que disent nos clients" : "Vous êtes venu chez nous ?")}</h2>
            <p className="lead" style={{ marginTop: 16 }}>
              {t(reviews.length ? `${average} sur 5, d'après ${reviews.length} avis.` : "Racontez votre expérience, votre avis aide les prochains visiteurs.")}
            </p>
          </div>
          <button type="button" className="btn btn-navy" onClick={() => setReviewOpen(true)}>{t("Laisser un avis")}</button>
        </div>
        {reviews.length > 0 && (
          <div className="revs" tabIndex={0} role="group" aria-label={t("Avis clients")}>
            {reviews.map((r, i) => (
              <figure key={r.id ?? i} className="rev">
                <Stars value={r.rating || 5} />
                <blockquote dir="auto">{r.review}</blockquote>
                <figcaption><strong><bdi>{r.name}</bdi></strong>{r.job && <span className="soft">{lang === "ar" ? "، " : ", "}{t(r.job)}</span>}</figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
      {reviewOpen && <ReviewModal onClose={() => setReviewOpen(false)} />}
    </section>
  );
}
