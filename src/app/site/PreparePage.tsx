import { useEffect, useState } from "react";
import { Check, MapPin } from "lucide-react";
import { waUrl } from "../../lib/whatsapp";
import { Backpack } from "./PrepareArt";
import Shell from "./Shell";
import { Crest, Forest, Reveal } from "./scenery";
import { useContent, useLang } from "./shared";
import { WhatsAppIcon } from "./WhatsApp";

const KEY = "yakoo-sac";
const read = (): string[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };

function Body() {
  const { t, to } = useLang();
  const text = useContent();
  const [packed, setPacked] = useState(read);
  // Une ligne écrite dans l'admin = une phrase, traduite à part
  const lines = (key: "prep_where" | "prep_bring" | "prep_rain" | "prep_safety") => text(key).split("\n").map((l) => l.trim()).filter(Boolean);
  const bag = lines("prep_bring");
  const done = bag.filter((x) => packed.includes(x)).length;
  const toggle = (x: string) => setPacked((now) => (now.includes(x) ? now.filter((p) => p !== x) : [...now, x]));
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(packed)); } catch { /* sans gravité */ } }, [packed]);
  const address = text("footer_address");
  return (
    <>
      <section className="page-hero is-drawn">
        <div className="wrap">
          <div>
            <h1>{t("Préparez votre journée")}</h1>
            <p>{t("Le chemin, le sac, la météo et la sécurité : tout ce qu'il faut savoir avant de partir.")}</p>
            <a href="#sac" className="btn btn-navy">{t("Faire mon sac")}</a>
          </div>
          <Backpack />
        </div>
      </section>
      <Crest to="#fff" back="#1B2A4A" />
      <section className="sec bg-white">
        <div className="wrap prep">
          <div>
            <h2>{t("Venir au parc")}</h2>
            <p className="prep-place">{address}</p>
            <a className="btn btn-amber" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`} target="_blank" rel="noopener noreferrer"><MapPin size={20} />{t("Voir l'itinéraire")}</a>
          </div>
          <ul className="prep-list">{lines("prep_where").map((l) => <Reveal as="li" key={l}>{t(l)}</Reveal>)}</ul>
        </div>
      </section>
      <section id="sac" className="sec bg-paper">
        <div className="wrap prep">
          <div>
            <h2>{t("Dans le sac")}</h2>
            <p className="lead">{t("Cochez au fur et à mesure : votre liste reste sur cet appareil.")}</p>
            <p className="prep-count" role="status">{t(done === bag.length ? "Le sac est prêt, il ne manque que vous." : `${done} sur ${bag.length} dans le sac`)}</p>
          </div>
          <div className="prep-bag">
            {bag.map((x) => (
              <button key={x} type="button" role="checkbox" aria-checked={packed.includes(x)} onClick={() => toggle(x)}>
                <span aria-hidden="true">{packed.includes(x) && <Check size={20} strokeWidth={3.5} />}</span>{t(x)}
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className="sec bg-white">
        <div className="wrap prep-two">
          {([["S'il pleut", "prep_rain"], ["En sécurité", "prep_safety"]] as const).map(([title, key]) => (
            <div key={key}><h2>{t(title)}</h2><ul className="prep-list">{lines(key).map((l) => <Reveal as="li" key={l}>{t(l)}</Reveal>)}</ul></div>
          ))}
        </div>
      </section>
      <Forest from="#fff" />
      <section className="sec on-navy">
        <div className="wrap prep-end">
          <h2>{t("Encore une question ?")}</h2>
          <div>
            <a className="btn btn-amber" href={waUrl(text("footer_phone"), t("Bonjour Yakoo Events, j'ai une question pour préparer ma journée."))} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={22} />{t("Écrivez-nous sur WhatsApp")}</a>
            <a className="btn btn-line" href={to("/suivi")}>{t("Suivre ma réservation")}</a>
          </div>
        </div>
      </section>
    </>
  );
}

export default function PreparePage() {
  return (
    <Shell path="/preparer" page="Préparer sa journée" title="Préparez votre journée" whatsapp="Bonjour Yakoo Events, j'ai une question pour préparer ma journée."
      description="Comment venir chez Yakoo Events, quoi mettre dans le sac, que faire s'il pleut et les règles de sécurité.">
      <Body />
    </Shell>
  );
}
