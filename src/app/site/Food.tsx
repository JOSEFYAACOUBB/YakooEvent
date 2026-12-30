import { useContext } from "react";
import { MEALS, MEALS_KEY, hasMenu, parseMeals } from "../../lib/meals";
import { PhotoGrid, useGallery } from "./Gallery";
import { Reveal } from "./scenery";
import { ContentContext, useLang } from "./shared";
import { TableArt } from "./TableArt";
import { Tale } from "./Tale";

/** On joue, et on mange aussi. Les photos sont celles de la galerie, dans la catégorie « Repas ». */
export default function Food() {
  const { t, to } = useLang();
  const menu = hasMenu(parseMeals(useContext(ContentContext)[MEALS_KEY]));
  const photos = useGallery("Repas").slice(0, 6).map((p) => ({ ...p, caption: p.caption || p.outing || "" }));
  return (
    <section id="repas" className="food">
      <div className="wrap">
        <div className="food-top">
          <div className="food-say">
            <Tale hour={0.58}>Ça creuse, l'aventure. À table !</Tale>
            <h2>{t("Chez Yakoo, on joue. Et on mange !")}</h2>
            <p className="lead">{t("Choisissez vos activités, puis la formule repas qui va avec. Nous préparons tout, vous n'avez qu'à vous asseoir.")}</p>
            <div className="food-go">
              {menu && <a href={to("/repas")} className="btn btn-navy">{t("Voir la carte des repas")}</a>}
              <a href="#contact" className={menu ? "btn btn-line" : "btn btn-navy"}>{t("Demander une formule repas")}</a>
            </div>
          </div>
          <ul className="meals">
            {MEALS.map((m, i) => <Reveal as="li" key={m.title} delay={i * 90}><h3>{t(m.title)}</h3><p>{t(m.desc)}</p></Reveal>)}
          </ul>
        </div>
        {photos.length > 0 && (
          <div className="food-photos">
            <h3>{t("À table avec nos groupes")}</h3>
            <PhotoGrid photos={photos} />
          </div>
        )}
      </div>
      <TableArt />
    </section>
  );
}
