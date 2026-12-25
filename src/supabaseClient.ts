import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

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
  const root = document.getElementById("root");
  if (root) {
    root.style.cssText = "padding:40px;font:18px/1.6 system-ui;color:#1B2A4A";
    root.textContent = import.meta.env.DEV
      ? `Configuration à corriger dans le fichier .env : ${problem} Puis relancez npm run dev.`
      : "Le site est momentanément indisponible.";
  }
  throw new Error(problem);
}

export const supabase = createClient(supabaseUrl, supabaseKey);
