import { useState } from "react";
import { Check } from "lucide-react";
import { agentForm } from "../../lib/agents";
import { usePublicForm } from "../../lib/forms";
import { sized } from "../../lib/photo";
import { PhotoGrid, useGallery } from "./Gallery";
import { PrivacyNote } from "./PrivacyNote";
import Shell from "./Shell";
import { Crest, Forest, Reveal } from "./scenery";
import { today, useLang } from "./shared";

type Info = {
  path: string; page: string; gallery: string; img: string;
  title: string; seo: string; h1: string; lead: string; why: [string, string][]; day: [string, string, string][];
  list: string; items: string[]; org: string; subject: string; whatsapp: string;
};

const GROUPS: Record<"company" | "school", Info> = {
  company: {
    path: "/entreprises", page: "Entreprises", gallery: "Team building",
    img: "https://images.unsplash.com/photo-1637511077877-3c6a00eb32ba?w=1200&h=1200&fit=crop&auto=format",
    title: "Team building en Tunisie",
    seo: "Team building et séminaires en pleine nature en Tunisie : kayak, tyrolienne, paintball, jeux d'équipe. Demandez votre devis.",
    h1: "Sortez l'équipe du bureau",
    lead: "Une journée de team building en pleine nature : des défis à relever ensemble, et des souvenirs qui durent plus longtemps qu'une réunion.",
    why: [
      ["Un programme pour votre équipe", "Vous nous donnez votre objectif, votre groupe et votre date. Nous composons la journée avec vous."],
      ["Pour tous les niveaux", "Des activités sportives et des jeux plus calmes, pour que personne ne reste sur le côté."],
      ["Un seul contact", "Activités, matériel et organisation : vous parlez à une seule équipe, du devis au jour J."],
    ],
    day: [
      ["09:00", "Accueil", "Arrivée du groupe et répartition des équipes."],
      ["09:30", "Défis en équipe", "Jeux de coopération et d'orientation pour se mettre en route."],
      ["13:00", "Pause déjeuner", "Un moment ensemble, au milieu des arbres."],
      ["14:30", "Aventure", "Tyrolienne, kayak, paintball ou tir à l'arc, selon votre choix."],
      ["17:00", "Bilan et photo d'équipe", "On compte les points, puis tout le monde sur la photo."],
    ],
    list: "Ce que nous organisons", items: ["Team building", "Séminaires au vert", "Journées de cohésion", "Fêtes d'entreprise"],
    org: "Entreprise", subject: "Demande de devis entreprise", whatsapp: "Bonjour Yakoo Events, je voudrais organiser un team building.",
  },
  school: {
    path: "/ecoles", page: "Écoles", gallery: "Écoles",
    img: "https://images.unsplash.com/photo-1480480565647-1c4385c7c0bf?w=1200&h=1200&fit=crop&auto=format",
    title: "Sorties scolaires en Tunisie",
    seo: "Sorties scolaires et de clubs en pleine nature en Tunisie : ateliers scientifiques, jeux et sport adaptés à chaque âge. Demandez votre devis.",
    h1: "La classe passe dehors",
    lead: "Des sorties en pleine nature pour les écoles, les clubs et les associations : on apprend, on bouge et on s'amuse, avec des activités adaptées à chaque âge.",
    why: [
      ["Adapté à chaque âge", "Indiquez l'âge des enfants : nous proposons les activités qui leur conviennent."],
      ["La sécurité d'abord", "Matériel vérifié, consignes expliquées avant chaque activité et encadrement sur place."],
      ["Apprendre en jouant", "Ateliers scientifiques, découverte de la nature et jeux d'équipe."],
    ],
    day: [
      ["09:00", "Accueil", "Arrivée du bus, présentation des encadrants et des consignes."],
      ["09:30", "Atelier nature ou scientifique", "Observer, expérimenter et poser toutes les questions."],
      ["12:00", "Pique-nique", "Une vraie pause à l'ombre des arbres."],
      ["13:30", "Jeux et parcours", "Jeux d'équipe, équilibre et activités sportives selon l'âge."],
      ["15:30", "Photo de groupe et retour", "Tout le monde sur la photo, puis au bus."],
    ],
    list: "Pour qui", items: ["Écoles et collèges", "Lycées", "Clubs et associations", "Scouts et colonies"],
    org: "École ou club", subject: "Demande de devis école", whatsapp: "Bonjour Yakoo Events, je voudrais organiser une sortie scolaire.",
  },
};

function QuoteForm({ info }: { info: Info }) {
  const { lang, t } = useLang();
  const [form, setForm] = useState({ org: "", name: "", email: "", phone: "", people: "", date: "", message: "" });
  const [state, setState] = useState<"" | "sending" | "sent">("");
  const [error, setError] = useState("");
  const { trap, send } = usePublicForm("contacts", "Votre message n'a pas pu être envoyé. Réessayez, ou appelez-nous au +216 56 501 005.");
  const input = (key: keyof typeof form, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className="field">
      <label htmlFor={`q-${key}`}>{t(label)}</label>
      <input id={`q-${key}`} name={key} className="inp" required value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} />
    </div>
  );
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state) return;
    setState("sending");
    setError("");
    const message = [
      info.subject, `${info.org} : ${form.org.trim()}`, `Téléphone : ${form.phone.trim()}`, `Personnes : ${form.people}`,
      `Date souhaitée : ${form.date ? form.date.split("-").reverse().join("/") : "à définir"}`,
      form.message.trim() && `Message : ${form.message.trim()}`, lang !== "fr" && `Langue du client : ${lang === "ar" ? "arabe" : "anglais"}`,
    ].filter(Boolean).join("\n");
    const refusal = await send({ full_name: form.name.trim(), email: form.email.trim(), message, status: "unread" });
    if (refusal) { setError(refusal); setState(""); } else setState("sent");
  };
  if (state === "sent") return (
    <div className="done" role="status">
      <h3 style={{ fontSize: "1.75rem" }}>{t("Demande envoyée")}</h3>
      <p>{t("Merci {x}. Notre équipe a bien reçu votre demande et vous répondra dans les plus brefs délais.", { x: form.name })}</p>
    </div>
  );
  return (
    <form className="form" onSubmit={submit} {...agentForm("demander_un_devis", `${info.subject} : prépare la demande pour Yakoo Event. Le visiteur relit et envoie lui-même.`)}>
      {trap}
      {input("org", info.org, { autoComplete: "organization", maxLength: 150 })}
      <div className="form-2">{input("name", "Votre nom", { autoComplete: "name", maxLength: 150 })}{input("phone", "Téléphone", { type: "tel", autoComplete: "tel", minLength: 8, maxLength: 40 })}</div>
      {input("email", "Email", { type: "email", autoComplete: "email" })}
      <div className="form-2">{input("people", "Nombre de personnes", { type: "number", min: 1, max: 10000 })}{input("date", "Date souhaitée (optionnel)", { type: "date", min: today(), required: false })}</div>
      <div className="field">
        <label htmlFor="q-message">{t("Message (optionnel)")}</label>
        <textarea id="q-message" name="message" className="inp" rows={4} maxLength={3000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
      </div>
      <button className="btn btn-amber btn-full" disabled={state === "sending"}>{t(state ? "Envoi en cours..." : "Demander un devis")}</button>
      {error && <p role="alert" className="err">{t(error)}</p>}
      <PrivacyNote />
    </form>
  );
}

function Body({ info }: { info: Info }) {
  const { t } = useLang();
  const photos = useGallery(info.gallery).slice(0, 6);
  return (
    <>
      <section className="page-hero">
        <div className="wrap">
          <div>
            <h1>{t(info.h1)}</h1>
            <p>{t(info.lead)}</p>
            <a href="#devis" className="btn btn-navy">{t("Demander un devis")}</a>
          </div>
          <img src={sized(photos[0]?.image ?? info.img, 800)} alt="" fetchPriority="high" />
        </div>
      </section>
      <Crest to="#fff" back="#1B2A4A" />
      <section className="sec bg-white">
        <div className="wrap">
          <div className="whys">{info.why.map(([h, p], i) => <Reveal key={h} delay={i * 90}><h2>{t(h)}</h2><p>{t(p)}</p></Reveal>)}</div>
        </div>
      </section>
      <section className="sec bg-paper">
        <div className="wrap day">
          <div>
            <h2>{t("Exemple de journée")}</h2>
            <p className="lead">{t("Un point de départ, à adapter avec vous.")}</p>
            <h3>{t(info.list)}</h3>
            <ul className="checks">{info.items.map((x) => <li key={x}><Check size={20} strokeWidth={3} />{t(x)}</li>)}</ul>
          </div>
          <ol>{info.day.map(([time, h, p]) => <Reveal as="li" key={time}><time dir="ltr">{time}</time><div><h3>{t(h)}</h3><p>{t(p)}</p></div></Reveal>)}</ol>
        </div>
      </section>
      {photos.length > 0 && <section className="sec bg-white"><div className="wrap"><div className="sec-head"><h2>{t("Nos sorties en photos")}</h2></div><PhotoGrid photos={photos} /></div></section>}
      <Forest from={photos.length ? "#fff" : "#F8F8F8"} />
      <section id="devis" className="sec on-navy">
        <div className="wrap contact">
          <div className="contact-info">
            <h2>{t("Votre devis")}</h2>
            <p className="lead">{t("Donnez-nous l'essentiel, nous vous répondons sous 24h avec une proposition.")}</p>
          </div>
          <div className="panel"><QuoteForm info={info} /></div>
        </div>
      </section>
    </>
  );
}

export default function GroupPage({ kind }: { kind: "company" | "school" }) {
  const info = GROUPS[kind];
  return <Shell path={info.path} page={info.page} title={info.title} description={info.seo} whatsapp={info.whatsapp}><Body info={info} /></Shell>;
}
