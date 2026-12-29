/** Les quatre formules du catalogue. Plats, prix et minimum se remplissent dans l'admin (Contenu du site, Carte des repas). */
export const MEALS = [
  { title: "Petit-déjeuner", desc: "Pour bien démarrer, avant la première activité." },
  { title: "Pause-café", desc: "Entre deux activités, ou pendant votre réunion." },
  { title: "Déjeuner", desc: "On pose le matériel et on recharge les batteries." },
  { title: "Repas de groupe", desc: "Tout le monde autour de la même table, à la fin de la journée." },
];

export const MEALS_KEY = "meals_menu";
export type MealInfo = { dishes: string; price: string; min: string; photo: string };

/** Toujours quatre fiches, dans l'ordre de MEALS ; une valeur illisible devient vide. */
export function parseMeals(saved?: string): MealInfo[] {
  let list: unknown;
  try { list = JSON.parse(saved || "[]"); } catch { list = []; }
  return MEALS.map((_, i) => {
    const m = (Array.isArray(list) && list[i]) || {};
    const text = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v).trim() : "");
    return { dishes: text(m.dishes), price: text(m.price), min: text(m.min), photo: /^https:\/\//.test(text(m.photo)) ? text(m.photo) : "" };
  });
}
export const dishesOf = (m: MealInfo) => m.dishes.split("\n").map((l) => l.trim()).filter(Boolean);
/** La carte existe dès qu'une formule a ses plats. */
export const hasMenu = (meals: MealInfo[]) => meals.some((m) => dishesOf(m).length > 0);
/** Prix écrit comme sur le site : 25.5 devient 25,5. */
export const priceOf = (m: MealInfo) => (Number(m.price) > 0 ? Number(m.price).toLocaleString("fr-FR") : "");
