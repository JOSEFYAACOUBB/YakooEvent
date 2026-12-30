import { useContext, useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { agentForm } from "../../lib/agents";
import { usePublicForm } from "../../lib/forms";
import { sized } from "../../lib/photo";
import { waUrl } from "../../lib/whatsapp";
import { PrivacyNote } from "./PrivacyNote";
import { WhatsAppIcon } from "./WhatsApp";
import { ContentContext, useContent, useLang } from "./shared";
import { Tale } from "./Tale";

export default function Contact() {
  const photo = useContext(ContentContext)["contact_map_img"];
  const { t } = useLang();
  const text = useContent();
  const [cName, setCName]       = useState("");
  const [cEmail, setCEmail]     = useState("");
  const [cMessage, setCMessage] = useState("");
  const [sent, setSent]         = useState(false);
  const [sending, setSending]   = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const { trap, send } = usePublicForm("contacts", "Votre message n'a pas pu être envoyé. Réessayez, ou appelez-nous au +216 56 501 005.");

  const handleContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setSendError(null);
    const refusal = await send({
      full_name: cName.trim(), email: cEmail.trim(), message: cMessage.trim(), status: 'unread',
    });
    setSending(false);
    if (refusal) setSendError(refusal);
    else setSent(true);
  };

  return (
    <section id="contact" className="sec on-navy">
      <div className="wrap contact">
        <div className="contact-info">
          <Tale hour="nuit">Le feu est allumé. Encore une question ? Venez vous asseoir.</Tale>
          <h2>{t("Contactez notre équipe")}</h2>
          <p className="lead">{t("Une question, une demande de devis sur mesure ou une réservation de groupe ? Nous répondons sous 24h.")}</p>
          <div className="contact-lines">
            <a href="tel:+21656501005"><Phone size={24} /><bdi dir="ltr">+216 56 501 005</bdi></a>
            <a href={waUrl(text("footer_phone"), t("Bonjour Yakoo Event, j'ai une question sur vos activités."))} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={24} />WhatsApp</a>
            <a href="mailto:yakoo.event@gmail.com"><Mail size={24} /><bdi dir="ltr">yakoo.event@gmail.com</bdi></a>
            <a href="https://www.google.com/maps/search/?api=1&query=Avenue%20Jugurtha%2C%20Tunis" target="_blank" rel="noopener noreferrer"><MapPin size={24} />{t("Avenue Jugurtha, Tunis")}</a>
          </div>
          {photo && <img src={sized(photo, 1000)} alt="" loading="lazy" className="contact-photo" />}
        </div>

        <div className="panel">
          {sent ? (
            <div className="done" role="status">
              <h3 style={{ fontSize: "1.75rem" }}>{t("Message envoyé")}</h3>
              <p>{t("Merci {x}. Notre équipe a bien reçu votre demande et vous répondra dans les plus brefs délais.", { x: cName })}</p>
              <button type="button" className="btn btn-navy" onClick={() => { setSent(false); setCName(""); setCEmail(""); setCMessage(""); }}>{t("Nouveau message")}</button>
            </div>
          ) : (
            <form onSubmit={handleContact} className="form" {...agentForm("ecrire_a_yakoo", "Prépare un message pour l'équipe de Yakoo Event. Le visiteur relit et envoie lui-même.")}>
              {trap}
              <div className="field">
                <label htmlFor="c-name">{t("Nom complet")}</label>
                <input id="c-name" name="nom" className="inp" type="text" autoComplete="name" value={cName} onChange={(e) => setCName(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="c-email">{t("Email")}</label>
                <input id="c-email" name="email" className="inp" type="email" autoComplete="email" value={cEmail} onChange={(e) => setCEmail(e.target.value)} required />
              </div>
              <div className="field">
                <label htmlFor="c-msg">{t("Message")}</label>
                <textarea id="c-msg" name="message" className="inp" rows={6} value={cMessage} onChange={(e) => setCMessage(e.target.value)} required />
              </div>
              <button type="submit" className="btn btn-amber btn-full" disabled={sending}>{t(sending ? "Envoi en cours..." : "Envoyer la demande")}</button>
              {sendError && <p role="alert" className="err">{t(sendError)}</p>}
              <PrivacyNote />
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
