import { createClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "./lib/api";

/** Client complet, avec la connexion : réservé à l'administration. Le site public utilise lib/api. */
export const supabase = createClient(supabaseUrl, supabaseKey);
