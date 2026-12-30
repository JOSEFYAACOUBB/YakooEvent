/*
 * Après « vite build » : écrit chaque page du site, dans chaque langue, avec son vrai contenu.
 * Google, les réseaux sociaux et les assistants IA lisent donc le site sans exécuter de code,
 * et le visiteur voit la page tout de suite. Crée aussi sitemap.xml, robots.txt et llms.txt.
 */
import fs from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { loadEnv } from "vite";

process.env.NODE_ENV = "production";
const DIST = "dist";
const env = { ...loadEnv("production", process.cwd(), "VITE_"), ...process.env };
const base = env.VITE_SUPABASE_URL, key = env.VITE_SUPABASE_ANON_KEY;

// ── Contenu publié, avec la clé publique : exactement ce qu'un visiteur peut lire ──
const TABLES = {
  site_content: "select=key_name,content_value",
  activities: "select=*",
  materiels: "select=id,name,category,image,description,total_qty,available_qty,rental_price_per_day,condition,location",
  faq: "select=*&order=display_order.asc",
  gallery: "select=*&order=display_order.asc,id.desc",
  packs: "select=*&order=price.asc",
  reviews: "select=*&status=eq.Publi%C3%A9",
  booking_options: "select=category,name&order=category.asc,name.asc",
};
const data = {};
await Promise.all(Object.entries(TABLES).map(async ([table, query]) => {
  try {
    const res = await fetch(`${base}/rest/v1/${table}?${query}`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`${res.status}`);
    data[table] = await res.json();
  } catch (e) { console.warn(`Contenu non lu (${table}) : ${e.message}. La page le chargera dans le navigateur.`); }
}));

// ── Photos de l'équipe à la bonne taille : l'hébergement les envoie entières, même à un téléphone ──
const wanted = new Set();
for (const rows of Object.values(data)) for (const row of rows) for (const value of Object.values(row)) {
  if (typeof value === "string" && value.startsWith(`${base}/storage/`)) wanted.add(value);
}
const photos = {};
const queue = [...wanted];
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let url; (url = queue.pop());) try {
    const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`${res.status}`);
    const original = Buffer.from(await res.arrayBuffer());
    const name = createHash("sha256").update(original).digest("hex").slice(0, 12);
    for (const width of [640, 1200]) {
      const light = await sharp(original).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 72 }).toBuffer();
      if (light.length >= original.length) continue;
      const file = `assets/photo-${name}-${width}.webp`;
      fs.writeFileSync(`${DIST}/${file}`, light);
      (photos[url] ??= {})[width] = `/${file}`;
    }
  } catch (e) { console.warn(`Photo gardée telle quelle (${url}) : ${e.message}`); }
}));
data.photos = photos;

// ── Le strict nécessaire d'un navigateur, pour que les pages puissent s'écrire ici ──
const noop = () => {};
class Watch { observe() {} unobserve() {} disconnect() {} }
const store = { getItem: () => null, setItem: noop, removeItem: noop };
const fake = {
  innerWidth: 390, innerHeight: 844, scrollY: 0, location: new URL("http://localhost/"),
  matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
  addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
};
Object.assign(globalThis, {
  window: fake, localStorage: store, sessionStorage: store, IntersectionObserver: Watch, ResizeObserver: Watch,
  document: { documentElement: { classList: { toggle: noop, add: noop, remove: noop } }, addEventListener: noop, referrer: "" },
  __YAKOO__: data,
});

// ── Police des titres : livrée par notre adresse, sans attendre un autre serveur. Elle n'entre jamais dans le dépôt ──
const TITLE_FONT = /https:\/\/cdn\.fontshare\.com\/[^"')]+\.woff2/g;
try {
  const [url] = fs.readFileSync(`${DIST}/index.html`, "utf8").match(TITLE_FONT);
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  const file = Buffer.from(await res.arrayBuffer());
  if (!res.ok || file.toString("latin1", 0, 4) !== "wOF2") throw new Error(`${res.status}`);
  fs.writeFileSync(`${DIST}/assets/titres.woff2`, file);
  for (const f of ["index.html", ...fs.readdirSync(`${DIST}/assets`).filter((f) => f.endsWith(".css")).map((f) => `assets/${f}`)]) {
    const before = fs.readFileSync(`${DIST}/${f}`, "utf8"), after = before.replace(TITLE_FONT, "/assets/titres.woff2");
    if (after !== before) fs.writeFileSync(`${DIST}/${f}`, after);
  }
} catch (e) { console.warn(`Police des titres laissée à son adresse d'origine : ${e.message}`); }

const site = await import(pathToFileURL(path.resolve("node_modules/.yakoo/prerender.js")).href);
const manifest = JSON.parse(fs.readFileSync(`${DIST}/.vite/manifest.json`, "utf8"));
const shell = fs.readFileSync(`${DIST}/index.html`, "utf8");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const json = (value) => JSON.stringify(value).replace(/</g, "\\u003c").replace(/\u2028|\u2029/g, " ");

/** Fichiers (code et styles) dont une page a besoin : le navigateur les demande tous en même temps. */
const SOURCE = { "/": "src/app/App.tsx", "/entreprises": "src/app/site/GroupPage.tsx", "/ecoles": "src/app/site/GroupPage.tsx", "/preparer": "src/app/site/PreparePage.tsx", "/repas": "src/app/site/MealsPage.tsx" };
function filesOf(page) {
  const js = new Set(), css = new Set();
  const visit = (name) => {
    const chunk = manifest[name];
    if (!chunk || js.has(chunk.file)) return;
    js.add(chunk.file);
    chunk.css?.forEach((f) => css.add(f));
    chunk.imports?.forEach(visit);
  };
  visit(SOURCE[page] ?? "src/app/site/LegalPage.tsx");
  return { js: [...js].filter((f) => !shell.includes(f)), css: [...css].filter((f) => !shell.includes(f)) };
}
const assets = fs.readdirSync(`${DIST}/assets`);
const font = (start) => assets.filter((f) => f.startsWith(start) && f.endsWith(".woff2"));
const FONTS = {
  latin: font("plus-jakarta-sans-latin-wght-normal"),
  ar: [...font("el-messiri-arabic-wght-normal"), ...font("ibm-plex-sans-arabic-arabic-400-normal")],
};
const LOCALE = { fr: "fr_FR", en: "en_US", ar: "ar_TN" };

function compose(page, lang, { html, head }) {
  const { js, css } = filesOf(page);
  const set = (text, test, value) => { if (!test.test(text)) throw new Error(`Balise absente de index.html : ${test}`); return text.replace(test, () => value); };
  let out = shell;
  out = set(out, /<html[^>]*>/, `<html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}">`);
  out = set(out, /<title>[^<]*<\/title>/, `<title>${esc(head.title)}</title>`);
  out = set(out, /<meta name="description"[^>]*>/, `<meta name="description" content="${esc(head.description)}" />`);
  out = set(out, /<meta property="og:url"[^>]*>/, `<meta property="og:url" content="${head.canonical}" />`);
  out = set(out, /<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${esc(head.title)}" />`);
  out = set(out, /<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${esc(head.description)}" />`);
  out = set(out, /<meta property="og:locale"[^>]*>/, `<meta property="og:locale" content="${LOCALE[lang]}" />`);
  // La page est déjà lisible : ses styles et ses polices passent avant le code
  // (en arabe, les polices sont lourdes : le code garde sa place pour que la page réponde vite)
  if (lang !== "ar") out = set(out, /<script type="module"/, '<script type="module" fetchpriority="low"');
  // La police des titres latins ne sert pas à la page arabe
  if (lang === "ar") out = set(out, /\s*<link rel="preload"[^>]*(?:fontshare|titres)[^>]*>/, "");
  const extra = [
    `<link rel="canonical" href="${head.canonical}" />`,
    ...head.alternates.map(([code, href]) => `<link rel="alternate" hreflang="${code}" href="${href}" />`),
    ...css.map((f) => `<link rel="stylesheet" crossorigin href="/${f}" />`),
    ...(lang === "ar" ? FONTS.ar : FONTS.latin).map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin />`),
    ...js.map((f) => `<link rel="modulepreload"${lang === "ar" ? "" : ' fetchpriority="low"'} crossorigin href="/${f}" />`),
    `<script type="application/ld+json">${json(site.businessOf(site.contentOf(data.site_content)))}</script>`,
  ].join("\n    ");
  out = set(out, /<\/head>/, `  ${extra}\n  </head>`);
  // Les photos sous l'écran n'arrivent que lorsqu'on s'en approche
  const body = html.replace(/<img (?![^>]*(?:loading=|fetchpriority=))/gi, '<img loading="lazy" ');
  return set(out, /<div id="root"><\/div>/, `<div id="root">${body}</div>\n    <script>window.__YAKOO__=${json(data)}</script>`);
}

// Coquille vide : administration, suivi privé et adresses inconnues (réponse 404)
fs.writeFileSync(`${DIST}/app.html`, shell);
fs.writeFileSync(`${DIST}/404.html`, shell.replace("index, follow", "noindex"));

const urls = [];
for (const page of site.PATHS) for (const { code } of site.LANGS) {
  const address = site.localPath(page, code);
  fake.location = new URL(address, "http://localhost");
  let out = shell;
  try { out = compose(page, code, await site.render(page, code, data)); }
  catch (e) { console.warn(`Page non écrite à l'avance (${address}) : ${e.stack}`); process.exitCode = env.STRICT ? 1 : 0; }
  const dir = path.join(DIST, address);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), out);
  urls.push([page, address]);
}

const day = new Date().toISOString().slice(0, 10);
const full = (page, code) => `${site.SITE_URL}${site.localPath(page, code)}`;
fs.writeFileSync(`${DIST}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map(([page, address]) => `  <url>
    <loc>${site.SITE_URL}${address}</loc>
    <lastmod>${day}</lastmod>
${[...site.LANGS.map(({ code }) => [code, full(page, code)]), ["x-default", full(page, "fr")]].map(([code, href]) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${href}"/>`).join("\n")}
  </url>`).join("\n")}
</urlset>
`);
fs.writeFileSync(`${DIST}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${site.SITE_URL}/sitemap.xml\n`);
fs.writeFileSync(`${DIST}/llms.txt`, site.llms(data));
fs.rmSync(`${DIST}/.vite`, { recursive: true, force: true });
console.log(`${urls.length} pages écrites à l'avance.`);
process.exit();
