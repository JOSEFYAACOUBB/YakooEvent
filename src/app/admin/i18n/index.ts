import { AR } from "./ar";

export type Lang = "fr" | "ar";

// Le français du code sert de clé. Dans ar.ts : « {} » = une valeur, « ~ » = s facultatif,
// « ^ » sépare le pluriel arabe de 3 à 10 du reste.
const key = (s: string) => s.replace(/’/g, "'").replace(/\s+/g, " ").trim().toLowerCase();
const exact = new Map<string, string>();
const patterns: { re: RegExp; ar: string }[] = [];
for (const line of AR.trim().split("\n")) {
  const [fr, ar] = line.split(" || ");
  if (!ar) continue;
  if (/\{\}|~/.test(fr)) {
    const source = key(fr).replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{\}/g, "\u0000").replace(/[{}]/g, "\\$&").replace(/\u0000/g, "(.+)").replace(/~/g, "s?");
    patterns.push({ re: new RegExp(`^${source}$`, "is"), ar });
  } else exact.set(key(fr), ar);
}

// La phrase la plus précise d'abord : « Supprimer le pack {} ? » avant « Supprimer {} »
const weight = (p: { re: RegExp }) => p.re.source.replace(/\(\.\+\)|\\/g, "").length;
patterns.sort((a, b) => weight(b) - weight(a));

// Sens de lecture protégé : un numéro (+216…) ou un montant (-200) se lit de gauche à droite
const isolate = (v: string) => `${/\p{L}/u.test(v) ? "\u2068" : "\u2066"}${v}\u2069`;

const MONTHS: [RegExp, string][] = [
  [/^janv/, "جانفي"], [/^f[ée]v/, "فيفري"], [/^mars/, "مارس"], [/^avr/, "أفريل"], [/^mai/, "ماي"], [/^juin/, "جوان"],
  [/^juil/, "جويلية"], [/^ao[uû]/, "أوت"], [/^sept/, "سبتمبر"], [/^oct/, "أكتوبر"], [/^nov/, "نوفمبر"], [/^d[ée]c/, "ديسمبر"],
];
const DATE = /^(?:(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche) )?(\d{1,2})(?:er)? ([a-zéû]+)\.?(?: (\d{4}))?(?:(?:,| à) (\d{1,2}:\d{2}))?$/i;
function date(text: string): string | undefined {
  const m = text.match(DATE);
  const month = m && MONTHS.find(([re]) => re.test(m[3].toLowerCase()))?.[1];
  if (!m || !month) return undefined;
  return [m[1] && exact.get(m[1].toLowerCase()), m[2], month, m[4], m[5]].filter(Boolean).join(" ");
}

function lookup(text: string): string | undefined {
  const k = key(text);
  const found = exact.get(k) ?? date(k);
  if (found) return found;
  const clean = text.replace(/’/g, "'").replace(/\s+/g, " ").trim();
  for (const { re, ar } of patterns) {
    const m = clean.match(re);
    if (!m) continue;
    const values = m.slice(1);
    let out = ar;
    if (ar.includes("^")) {
      const n = Number([...values].reverse().find((v) => /^\d+$/.test(v))) % 100;
      out = ar.split("^")[n >= 3 && n <= 10 ? 0 : 1];
    }
    let i = 0;
    // Chaque valeur est isolée : un nom français ou un numéro garde son sens de lecture
    return out.replace(/\{\}/g, () => { const v = values[i++]; return isolate(exact.get(key(v)) ?? date(key(v)) ?? v); });
  }
  return undefined;
}

let lang: Lang = "fr";
try { if (localStorage.getItem("yakoo-admin-lang") === "ar") lang = "ar"; } catch { /* sans gravité */ }
export const adminLang = () => lang;
export function setAdminLang(next: Lang) {
  lang = next;
  try { localStorage.setItem("yakoo-admin-lang", next); } catch { /* sans gravité */ }
}

/** Mois (0 = janvier) et jours (0 = lundi) courts, pour les graphiques. */
export const shortMonth = (i: number) => lang === "ar" ? MONTHS[i][1] : ["Jan", "Fév", "Mar", "Avr", "Mai", "Jun", "Jul", "Aoû", "Sep", "Oct", "Nov", "Déc"][i];
export const shortDay = (i: number) => lang === "ar" ? tr(["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"][i]) : ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"][i];
export const YEAR = Array.from({ length: 12 }, (_, i) => i);
export const WEEK = Array.from({ length: 7 }, (_, i) => i);

const cache = new Map<string, string>();
/** Texte de l'administration dans la langue choisie. Sans traduction, le texte français reste. */
export function tr(text: string): string {
  if (lang === "fr") return text;
  if (/^\s*[+-]\s?\d[\d\s.,]*$/.test(text)) return isolate(text);
  if (!/[a-zà-ÿ]/i.test(text)) return text;
  const known = cache.get(text);
  if (known !== undefined) return known;
  const found = lookup(text);
  const out = found === undefined ? text : text.match(/^\s*/)![0] + found + text.match(/\s*$/)![0];
  if (cache.size > 3000) cache.clear();
  cache.set(text, out);
  return out;
}
