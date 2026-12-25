import { DICTIONARY } from "./dictionary";

export type SiteLang = "fr" | "en" | "ar";
export const LANGS: { code: SiteLang; short: string; name: string }[] = [
  { code: "fr", short: "FR", name: "Français" },
  { code: "en", short: "EN", name: "English" },
  { code: "ar", short: "ع", name: "العربية" },
];

/** Même clé quelles que soient les majuscules ou la forme de l'apostrophe. */
export const norm = (s: string) => s.trim().replace(/’/g, "'").replace(/\s+/g, " ").toLowerCase();

const base: Record<"en" | "ar", Record<string, string>> = { en: {}, ar: {} };
for (const line of DICTIONARY.trim().split("\n")) {
  const [fr, en, ar] = line.split(" || ");
  base.en[norm(fr)] = en;
  base.ar[norm(fr)] = ar;
}

const NUMBER = /\d+(?:[.,]\d+)?(?:\s?[–-]\s?\d+)?/g;
/** Garde un numéro ou une plage dans le bon ordre au milieu d'un texte arabe. */
export const ltr = (s: string) => `\u2066${s}\u2069`;

/** Traductions ajoutées dans l'admin, enregistrées dans site_content (i18n_en, i18n_ar). */
export function parseCustom(json?: string): Record<string, string> {
  try {
    const value = JSON.parse(json || "{}");
    return Object.fromEntries(Object.entries(value).filter(([, v]) => typeof v === "string" && v)) as Record<string, string>;
  } catch { return {}; }
}

/** Traduction d'un texte français, ou undefined s'il n'y en a pas. */
export function lookup(lang: SiteLang, text: string, custom: Record<string, string> = {}): string | undefined {
  if (lang === "fr") return text;
  const key = norm(text);
  const exact = custom[key] || base[lang][key];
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

export function initialLang(): SiteLang {
  const known = (v: string | null): v is SiteLang => v === "fr" || v === "en" || v === "ar";
  const asked = new URLSearchParams(window.location.search).get("lang");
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
  if (lang === "fr") url.searchParams.delete("lang");
  else url.searchParams.set("lang", lang);
  window.history.replaceState(window.history.state, "", url);
}
