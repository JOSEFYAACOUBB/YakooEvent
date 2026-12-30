import { DICTIONARY } from "./dictionary";

export type SiteLang = "fr" | "en" | "ar";
export const LANGS: { code: SiteLang; short: string; name: string }[] = [
  { code: "fr", short: "FR", name: "Français" },
  { code: "en", short: "EN", name: "English" },
  { code: "ar", short: "ع", name: "العربية" },
];

/** Le nom s'écrit « Yakoo Event », même dans un ancien texte enregistré avec un « s ». */
export const brand = (s: string) => s.replace(/Yakoo Events/g, "Yakoo Event");

/** Même clé quelles que soient les majuscules ou la forme de l'apostrophe. */
export const norm = (s: string) => brand(s).trim().replace(/’/g, "'").replace(/\s+/g, " ").toLowerCase();

const base: Record<"en" | "ar", Record<string, string>> = { en: {}, ar: {} };
for (const line of DICTIONARY.trim().split("\n")) {
  const [fr, en, ar] = line.split(" || ");
  base.en[norm(fr)] = en;
  base.ar[norm(fr)] = ar;
}

// Sens inverse : un texte écrit en arabe ou en anglais dans l'admin retrouve son original français
const source: Record<string, string> = {};
for (const line of DICTIONARY.trim().split("\n")) {
  const [fr, en, ar] = line.split(" || ");
  if (/[#^{]/.test(line)) continue;
  // Un seul mot anglais peut vouloir dire autre chose en français (« Location ») : on ne le devine pas
  for (const [text, sure] of [[ar, true], [en, en.trim().includes(" ")]] as [string, boolean][]) {
    const key = norm(text);
    if (sure && !(key in base.en) && !(key in source)) source[key] = fr;
  }
}

const NUMBER = /\d+(?:[.,]\d+)?(?:\s?[–-]\s?\d+)?/g;
/** Garde un numéro ou une plage dans le bon ordre au milieu d'un texte arabe. */
export const ltr = (s: string) => `\u2066${s}\u2069`;

/** Traductions ajoutées dans l'admin, enregistrées dans site_content (i18n_fr, i18n_en, i18n_ar). */
export function parseCustom(json?: string): Record<string, string> {
  try {
    const value = JSON.parse(json || "{}");
    return Object.fromEntries(Object.entries(value).filter(([, v]) => typeof v === "string" && v)) as Record<string, string>;
  } catch { return {}; }
}

/** Traduction d'un texte français, ou undefined s'il n'y en a pas. */
export function lookup(lang: SiteLang, text: string, custom: Record<string, string> = {}): string | undefined {
  text = brand(text);
  const original = source[norm(text)];
  if (lang === "fr") return custom[norm(text)] || original || (/\p{Script=Arabic}/u.test(text) ? undefined : text);
  if (lang === "ar" && /\p{Script=Arabic}/u.test(text)) return custom[norm(text)] || text;
  const key = norm(text);
  const exact = custom[key] || base[lang][key] || (original && base[lang][norm(original)]);
  if (exact) return exact;
  const numbers = key.match(NUMBER);
  if (!numbers) return undefined;
  let found = base[lang][key.replace(NUMBER, "#")];
  if (!found) {
    // « 4,5 sur 5, d'après 1 avis. » : le dernier nombre peut être écrit en toutes lettres dans la clé
    let left = numbers.length;
    found = base[lang][key.replace(NUMBER, (n) => (--left === 0 ? n : "#"))];
  }
  if (!found) return undefined;
  if (lang === "ar" && found.includes("^")) {
    const last = Number(numbers[numbers.length - 1].split(/[–-]/).pop()!.trim()) % 100;
    found = found.split("^")[last >= 3 && last <= 10 ? 0 : 1];
  }
  let i = 0;
  return found.replace(/#/g, () => { const n = numbers[i++]; return lang === "ar" ? ltr(n) : n; });
}

/** « /en/repas » → anglais et « /repas ». Le français n'a pas de préfixe. */
export function splitPath(pathname: string): { lang?: "en" | "ar"; page: string } {
  const [, code, rest] = /^\/(en|ar)(\/.*)?$/.exec(pathname) ?? [];
  return { lang: code as "en" | "ar" | undefined, page: (code ? rest ?? "" : pathname).replace(/\/+$/, "") || "/" };
}
/** Adresse d'une page dans une langue : « /#packs » → « /en#packs ». */
export const localPath = (path: string, lang: SiteLang) => (lang === "fr" ? path : `/${lang}${path.replace(/^\/(?=$|[#?])/, "")}`);

export function initialLang(): SiteLang {
  const known = (v?: string | null): v is SiteLang => v === "fr" || v === "en" || v === "ar";
  const asked = splitPath(window.location.pathname).lang ?? new URLSearchParams(window.location.search).get("lang");
  if (known(asked)) {
    try { localStorage.setItem("yakoo-lang", asked); } catch { /* sans gravité */ }
    return asked;
  }
  try {
    const saved = localStorage.getItem("yakoo-lang");
    if (known(saved)) return saved;
  } catch { /* stockage bloqué : français */ }
  return "fr";
}

export function rememberLang(lang: SiteLang) {
  try { localStorage.setItem("yakoo-lang", lang); } catch { /* sans gravité */ }
  const url = new URL(window.location.href);
  url.searchParams.delete("lang");
  url.pathname = localPath(splitPath(url.pathname).page, lang);
  window.history.replaceState(window.history.state, "", url);
}
