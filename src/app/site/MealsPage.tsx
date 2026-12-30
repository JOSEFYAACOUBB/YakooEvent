import { useContext, useState } from "react";
import { Download } from "lucide-react";
import { MEALS, MEALS_KEY, dishesOf, hasMenu, parseMeals, priceOf } from "../../lib/meals";
import { sized } from "../../lib/photo";
import { waUrl } from "../../lib/whatsapp";
import Shell from "./Shell";
import { Crest, Reveal } from "./scenery";
import { ContentContext, useContent, useLang } from "./shared";
import { MealArt, TableArt } from "./TableArt";
import { WhatsAppIcon } from "./WhatsApp";

function Body() {
  const { t, to, lang } = useLang();
  const text = useContent();
  const meals = parseMeals(useContext(ContentContext)[MEALS_KEY]);
  const [broken, setBroken] = useState<string[]>([]);
  const photoOf = (i: number) => (broken.includes(meals[i].photo) ? "" : meals[i].photo);
  const [state, setState] = useState<"" | "busy" | "failed">("");
  const download = async () => {
    setState("busy");
    try {
      const { downloadMeals } = await import("./mealsPdf");
      await downloadMeals(meals, lang, t, { phone: text("footer_phone"), address: text("footer_address") });
      setState("");
    } catch { setState("failed"); }
  };
  const ask = (msg: string) => waUrl(text("footer_phone"), t(msg));
  return (
    <>
      <section className="page-hero is-drawn">
        <div className="wrap">
          <div>
            <h1>{t("La carte des repas")}</h1>
            <p>{t("Quatre formules pour votre groupe, du petit-déjeuner au repas de fin de journée.")}</p>
            {hasMenu(meals)
              ? <button type="button" className="btn btn-navy" onClick={download} disabled={state === "busy"}><Download size={20} />{t(state === "busy" ? "Préparation..." : "Télécharger la carte en PDF")}</button>
              : <a href={to("/#contact")} className="btn btn-navy">{t("Demander une formule repas")}</a>}
            {state === "failed" && <p role="alert">{t("Le PDF n'a pas pu être créé. Réessayez.")}</p>}
          </div>
          <MealArt />
        </div>
      </section>
      <Crest to="#FFF1D6" back="#1B2A4A" />
      <section className="food">
        <div className="wrap carte">
          {MEALS.map((m, i) => {
            const dishes = dishesOf(meals[i]), price = priceOf(meals[i]), min = Number(meals[i].min);
            return (
              <Reveal as="article" key={m.title} delay={(i % 2) * 90}>
                {meals.some((_, n) => photoOf(n)) && <div className="carte-photo">{photoOf(i) ? <img src={sized(photoOf(i), 1000)} alt="" loading="lazy" onError={() => setBroken((b) => [...b, meals[i].photo])} /> : <MealArt />}</div>}
                <h2>{t(m.title)}</h2>
                <p>{t(m.desc)}</p>
                <p className="carte-price">{price ? <><strong><bdi>{price} {t("TND")}</bdi></strong> {t("par personne")}</> : <strong>{t("Prix sur demande")}</strong>}{min > 1 && <span>{t(`Dès ${min} personnes`)}</span>}</p>
                {dishes.length > 0 ? <ul>{dishes.map((d) => <li key={d}>{t(d)}</li>)}</ul> : <p>{t("Menu sur demande")}</p>}
              </Reveal>
            );
          })}
        </div>
        <TableArt />
      </section>
      <section className="sec bg-paper">
        <div className="wrap prep-end">
          <h2>{t("On met la table ?")}</h2>
          <div>
            <a className="btn btn-amber" href={ask("Bonjour Yakoo Events, je voudrais une formule repas pour mon groupe.")} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={22} />{t("Écrivez-nous sur WhatsApp")}</a>
            <a className="btn btn-navy" href={to("/#reservation")}>{t("Réserver")}</a>
          </div>
        </div>
      </section>
    </>
  );
}

export default function MealsPage() {
  return (
    <Shell path="/repas" page="Carte des repas" title="La carte des repas" whatsapp="Bonjour Yakoo Events, je voudrais une formule repas pour mon groupe."
      description="Petit-déjeuner, pause-café, déjeuner et repas de groupe : les formules repas de Yakoo Events.">
      <Body />
    </Shell>
  );
}
