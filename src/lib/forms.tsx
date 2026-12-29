import { useRef } from "react";
import { supabase } from "../supabaseClient";

/** Refus de la base (supabase/migrations/spam_protection.sql) → texte pour le visiteur. */
const REFUSALS: Record<string, string> = {
  spam_limit: "Trop d'envois en peu de temps. Réessayez plus tard, ou appelez-nous au +216 56 501 005.",
  spam_duplicate: "Nous avons déjà reçu cette demande. Inutile de la renvoyer.",
  spam_links: "Merci de retirer les liens de votre texte, puis de réessayer.",
  day_full: "Il ne reste plus assez de places ce jour-là. Choisissez une autre date, ou appelez-nous.",
  spam_phone: "Vérifiez votre numéro de téléphone : il doit contenir au moins 8 chiffres.",
};

/** Vrai dès qu'une personne touche la page, clique ou tape (un script seul n'y arrive pas). */
let human = false;
if (typeof window !== "undefined") {
  const seen = (e: Event) => { if (e.isTrusted) human = true; };
  for (const type of ["pointerdown", "keydown"]) window.addEventListener(type, seen, { capture: true, passive: true });
}

/**
 * Envoi d'un formulaire public. `trap` est à placer dans le formulaire : ce champ
 * invisible bloque l'envoi des robots qui le remplissent. Le remplissage automatique du
 * navigateur peut aussi y écrire : une vraie personne n'est donc jamais bloquée.
 * `send` renvoie null si tout va bien, sinon le message à afficher.
 */
export function usePublicForm(table: "reservations" | "contacts" | "reviews", failure: string) {
  const input = useRef<HTMLInputElement>(null);
  const trap = (
    <div aria-hidden="true" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>
      <input ref={input} type="text" name="yk_extra" tabIndex={-1} readOnly autoComplete="off" defaultValue="" />
    </div>
  );
  const send = async (row: Record<string, unknown>): Promise<string | null> => {
    if (input.current?.value && !human) return failure;
    const { error } = await supabase.from(table).insert(row);
    if (!error) return null;
    console.error(error);
    return REFUSALS[error.message] ?? failure;
  };
  return { trap, send };
}

/** Même règle que la base, qui n'écrit qu'aux adresses de cette forme. */
export const isEmail = (x: string) => /^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>"]+$/.test(x.trim());
