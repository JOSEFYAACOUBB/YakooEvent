/*
 * Contenu du site au moment de la publication, écrit dans la page par scripts/prerender.mjs.
 * La page est donc complète dès son arrivée. Chaque section demande ensuite la version à jour.
 */
import { brand } from "./i18n";

export type Snapshot = Partial<Record<"site_content" | "activities" | "materiels" | "faq" | "gallery" | "packs" | "reviews" | "booking_options", any[]>> & {
  /** Photos préparées à la publication : adresse d'origine → version légère pour chaque largeur. */
  photos?: Record<string, Record<number, string>>;
};

/** Lignes d'une table, ou undefined si la page a été publiée sans elles. */
export const published = (table: Exclude<keyof Snapshot, "photos">): any[] | undefined => (globalThis as { __YAKOO__?: Snapshot }).__YAKOO__?.[table];

export const contentOf = (rows: any[] = []): Record<string, string> => Object.fromEntries(rows.map((r) => [r.key_name, brand(r.content_value ?? "")]));
