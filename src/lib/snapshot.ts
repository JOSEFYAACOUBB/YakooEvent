/*
 * Contenu du site au moment de la publication, écrit dans la page par scripts/prerender.mjs.
 * La page est donc complète dès son arrivée. Chaque section demande ensuite la version à jour.
 */
export type Snapshot = Partial<Record<"site_content" | "activities" | "materiels" | "faq" | "gallery" | "packs" | "reviews" | "booking_options", any[]>>;

/** Lignes d'une table, ou undefined si la page a été publiée sans elles. */
export const published = (table: keyof Snapshot): any[] | undefined => (globalThis as { __YAKOO__?: Snapshot }).__YAKOO__?.[table];

export const contentOf = (rows: any[] = []): Record<string, string> => Object.fromEntries(rows.map((r) => [r.key_name, r.content_value]));
