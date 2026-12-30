import { PostgrestClient } from "@supabase/postgrest-js";

/*
 * Accès à la base pour le site public. Il ne contient que la lecture des tables et l'envoi des
 * formulaires : les visiteurs ne téléchargent pas la connexion ni le reste, utiles à l'administration.
 */
export const supabaseUrl: string = import.meta.env.VITE_SUPABASE_URL || "";
export const supabaseKey: string = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

/** Explique une mauvaise configuration, au lieu de laisser une page blanche. */
function configProblem(): string | null {
  if (!/^https?:\/\//.test(supabaseUrl)) return "VITE_SUPABASE_URL doit être l'adresse du projet : https://xxxx.supabase.co";
  if (!supabaseKey) return "VITE_SUPABASE_ANON_KEY est vide.";
  let role = "";
  try { role = JSON.parse(atob(supabaseKey.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role; } catch { /* clé au nouveau format */ }
  if (role === "service_role" || supabaseKey.startsWith("sb_secret_")) return "VITE_SUPABASE_ANON_KEY contient une clé secrète. Mettez la clé publique (anon ou publishable).";
  return null;
}

const problem = configProblem();
if (problem) {
  const root = import.meta.env.SSR ? null : document.getElementById("root");
  if (root) {
    root.style.cssText = "padding:40px;font:18px/1.6 system-ui;color:#1B2A4A";
    root.textContent = import.meta.env.DEV
      ? `Configuration à corriger dans le fichier .env : ${problem} Puis relancez npm run dev.`
      : "Le site est momentanément indisponible.";
  }
  throw new Error(problem);
}

export const api = new PostgrestClient(`${supabaseUrl}/rest/v1`, { fetch: (...args) => fetch(...args), headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` } });
