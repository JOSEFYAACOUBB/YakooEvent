import { adminLang, tr } from "./index";

/**
 * Traduit les textes affichés par les pages de l'administration.
 * Un fichier l'utilise avec « @jsxImportSource » sur sa première ligne : tout texte écrit
 * en français y devient arabe si l'arabe est choisi, sans rien changer d'autre dans la page.
 * translate="no" protège ce qui vient des clients (nom, message, avis).
 */
const ATTRIBUTES = ["title", "placeholder", "aria-label", "alt", "data-label"];
const isText = (c: unknown): c is string | number => typeof c === "string" || typeof c === "number";
const isEmpty = (c: unknown) => c === null || c === undefined || typeof c === "boolean";

function children(list: unknown[]): unknown[] {
  const out = [...list];
  for (let i = 0; i < out.length; i++) {
    if (!isText(out[i])) continue;
    // « 3 », « option », « s » : ces morceaux forment une seule phrase
    let end = i;
    while (end + 1 < out.length && (isText(out[end + 1]) || isEmpty(out[end + 1]))) end++;
    const run = out.slice(i, end + 1);
    const phrase = run.filter(isText).join("");
    const whole = tr(phrase);
    if (whole !== phrase) out.splice(i, run.length, whole, ...run.slice(1).map(() => null));
    else run.forEach((c, n) => { if (typeof c === "string") out[i + n] = tr(c); });
    i = end;
  }
  return out;
}

export function localize(type: unknown, props: Record<string, any>): Record<string, any> {
  if (adminLang() === "fr" || !props) return props;
  if (props.translate === "no") return props;
  const next = { ...props };
  if (typeof type === "string") for (const name of ATTRIBUTES) if (typeof next[name] === "string") next[name] = tr(next[name]);
  // Une option sans valeur enregistre son texte : elle doit rester en français dans la base
  if (type === "option" && props.value === undefined) next.value = [props.children].flat().filter(isText).join("");
  if (typeof props.children === "string") next.children = tr(props.children);
  else if (Array.isArray(props.children)) next.children = children(props.children);
  return next;
}
