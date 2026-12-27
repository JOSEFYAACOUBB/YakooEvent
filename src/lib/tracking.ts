import { supabase } from "../supabaseClient";
import type { SiteLang } from "./i18n";

/*
 * Suivi d'une réservation par lien privé. Le code (128 bits au hasard) est créé dans le navigateur,
 * enregistré dans booking_details.track, et placé après « # » : il n'est donc jamais envoyé
 * à l'hébergeur ni aux statistiques. La base répond sans nom, téléphone ni email.
 */
export type Booking = { status: string; day: string; arrival: string | null; people: number | null; activity: string };

export const newTrack = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
export const isTrack = (s: string) => /^[0-9a-f]{32}$/.test(s);
export const trackPath = (track: string, lang: SiteLang) => `/suivi${lang === "fr" ? "" : `?lang=${lang}`}#${track}`;

const KEY = "yakoo-suivi";
export const savedTrack = () => { try { const s = localStorage.getItem(KEY) ?? ""; return isTrack(s) ? s : ""; } catch { return ""; } };
export const saveTrack = (track: string) => { try { if (track) localStorage.setItem(KEY, track); else localStorage.removeItem(KEY); } catch { /* sans gravité */ } };

/** null : aucune réservation pour ce lien. Une erreur est lancée si le service ne répond pas. */
export async function readBooking(track: string): Promise<Booking | null> {
  const { data, error } = await supabase.rpc("booking_status", { p_track: track });
  if (error) throw new Error(error.message);
  return (data as Booking[] | null)?.[0] ?? null;
}
