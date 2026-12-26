import { createHash } from "node:crypto";

/**
 * Signe un envoi de photo vers Cloudinary (fonction serveur Vercel).
 * Seuls les administrateurs connectés obtiennent une signature, et la clé
 * secrète Cloudinary ne quitte jamais le serveur.
 */
const FOLDERS = ["activities", "materiels", "site", "gallery"];

export default async function handler(req, res) {
  const send = (status, body) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    res.end(JSON.stringify(body));
  };

  if (req.method !== "POST") return send(405, { error: "Méthode non autorisée." });

  const {
    CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: apiSecret,
    VITE_SUPABASE_URL: supabaseUrl, VITE_SUPABASE_ANON_KEY: supabaseKey,
  } = process.env;
  if (!cloudName || !apiKey || !apiSecret || !supabaseUrl || !supabaseKey) {
    return send(500, { error: "Cloudinary n'est pas configuré sur le serveur (voir .env.example)." });
  }

  const folder = new URL(req.url, "http://localhost").searchParams.get("folder");
  if (!FOLDERS.includes(folder)) return send(400, { error: "Dossier inconnu." });

  const authorization = req.headers.authorization ?? "";
  if (!authorization.startsWith("Bearer ")) return send(401, { error: "Connexion requise." });

  try {
    const check = await fetch(`${supabaseUrl}/rest/v1/rpc/is_admin`, {
      method: "POST",
      headers: { apikey: supabaseKey, authorization, "Content-Type": "application/json" },
      body: "{}",
    });
    if (!check.ok || (await check.json()) !== true) {
      return send(403, { error: "Réservé aux administrateurs." });
    }
  } catch {
    return send(502, { error: "Vérification du compte impossible." });
  }

  // Paramètres signés : triés par ordre alphabétique, puis la clé secrète
  const params = {
    allowed_formats: "jpg,png,webp,gif,avif",
    folder: `yakoo/${folder}`,
    timestamp: String(Math.floor(Date.now() / 1000)),
  };
  const toSign = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join("&");
  const signature = createHash("sha1").update(toSign + apiSecret).digest("hex");

  return send(200, { cloudName, fields: { ...params, api_key: apiKey, signature } });
}
