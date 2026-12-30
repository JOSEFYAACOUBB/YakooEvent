import { addToDay, bookDay } from "./day";
import { norm } from "./i18n";

/*
 * Outils proposés aux assistants IA qui naviguent pour un visiteur (WebMCP).
 * Ils lisent et préparent, mais n'envoient jamais rien : c'est la personne qui valide le formulaire.
 */

/** Décrit un formulaire aux assistants. Sans envoi automatique : le bouton reste à la personne. */
export const agentForm = (name: string, description: string) => ({ toolname: name, tooldescription: description }) as Record<string, string>;

type Tool = { name: string; description: string; inputSchema: object; annotations?: object; execute: (input: any) => Promise<unknown> };
type Context = { registerTool: (tool: Tool, options?: { signal: AbortSignal }) => unknown };

export type AgentActivity = { nom: string; categorie: string; details: string };

export function offerTools(list: () => AgentActivity[]) {
  const context: Context | undefined = (document as any).modelContext ?? (navigator as any).modelContext;
  if (!context?.registerTool) return;
  const stop = new AbortController();
  const answer = (value: unknown) => ({ content: [{ type: "text", text: JSON.stringify(value) }] });
  const tools: Tool[] = [
    {
      name: "lister_activites",
      description: "Liste les activités de Yakoo Event en Tunisie, avec leur catégorie, leur durée et l'âge minimum quand ils sont connus.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
      execute: async () => answer(list()),
    },
    {
      name: "preparer_reservation",
      description: "Ajoute des activités à la journée du visiteur et ouvre le formulaire de réservation. N'envoie rien : le visiteur indique la date, le groupe et ses coordonnées, puis envoie lui-même.",
      inputSchema: {
        type: "object",
        properties: { activites: { type: "array", items: { type: "string" }, minItems: 1, description: "Noms exacts, tels que donnés par lister_activites." } },
        required: ["activites"],
      },
      execute: async ({ activites }) => {
        const asked: string[] = Array.isArray(activites) ? activites.map(String) : [];
        const known = list().map((a) => a.nom);
        const found = asked.flatMap((x) => known.filter((n) => norm(n) === norm(x)));
        found.forEach(addToDay);
        if (found.length) bookDay();
        return answer({ ajoutees: found, inconnues: asked.filter((x) => !known.some((n) => norm(n) === norm(x))), suite: "Le visiteur doit compléter et envoyer le formulaire." });
      },
    },
  ];
  for (const tool of tools) {
    try { Promise.resolve(context.registerTool(tool, { signal: stop.signal })).catch(() => {}); } catch { /* version du navigateur non prise en charge */ }
  }
  return () => stop.abort();
}
