import { useSyncExternalStore } from "react";
import { norm } from "./i18n";

/**
 * « Ma journée » : ce que le visiteur a choisi, partagé entre les activités et le formulaire,
 * et retenu dans son navigateur jusqu'à l'envoi de la demande.
 */
const KEY = "yakoo-day";
const MAX = 40;
let items: string[] = [];
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
  if (Array.isArray(saved)) items = saved.filter((x) => typeof x === "string" && x && x.length < 200).slice(0, MAX);
} catch { /* stockage bloqué : la liste vit le temps de la visite */ }

const listeners = new Set<() => void>();
function set(next: string[]) {
  items = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* sans gravité */ }
  listeners.forEach((l) => l());
}

export const useDay = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => items, () => items);
export const inDay = (list: string[], name: string) => list.some((x) => norm(x) === norm(name));
export const addToDay = (name: string) => { if (!inDay(items, name) && items.length < MAX) set([...items, official(name)]); };
export const removeFromDay = (name: string) => set(items.filter((x) => norm(x) !== norm(name)));
export const toggleDay = (name: string) => (inDay(items, name) ? removeFromDay(name) : addToDay(name));
export const clearDay = () => set([]);

// Une activité du site et une option du formulaire peuvent porter le même nom : on garde celui du formulaire
const known: { activities?: string[]; options?: string[]; gear?: string[] } = {};
const official = (name: string) => known.options?.find((o) => norm(o) === norm(name)) ?? name.trim();

/** Matériel de la section Équipements : une location, même s'il n'est pas dans les options du formulaire. */
export const isGear = (name: string) => inDay(known.gear ?? [], name);

/** Noms chargés depuis la base. Une fois toutes les listes connues, un ancien choix supprimé du site est retiré. */
export function declare(kind: "activities" | "options" | "gear", names: string[]) {
  known[kind] = names;
  const all = known.activities && known.options && known.gear ? [...known.activities, ...known.options, ...known.gear] : null;
  const next = items.filter((x) => !all || inDay(all, x)).map(official);
  if (next.join("\n") !== items.join("\n")) set(next);
}

/** Ouvre le formulaire, directement à l'étape « groupe et date » si des choix sont déjà faits. */
export const BOOK = "yakoo-book";
export const bookDay = () => {
  window.dispatchEvent(new Event(BOOK));
  setTimeout(() => document.getElementById("reservation")?.scrollIntoView({ behavior: "smooth" }), 50);
};
