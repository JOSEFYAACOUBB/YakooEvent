import type { SiteLang } from "../../lib/i18n";
import { MEALS, type MealInfo, dishesOf, priceOf } from "../../lib/meals";
import { sized } from "../../lib/photo";
import { loadImage, savePdf } from "../../lib/pdf";

const W = 1654, H = 2339, SIDE = 120, GAP = 80; // A4 à 200 points par pouce
const NAVY = "#1B2A4A", SLATE = "#56637F", AMBER = "#F5A623", CREAM = "#FFF1D6";
const ltr = (s: string) => `\u2066${s}\u2069`;

/** Carte des repas en PDF : une page A4, dans la langue du visiteur. */
export async function downloadMeals(meals: MealInfo[], lang: SiteLang, t: (s: string) => string, contact: { phone: string; address: string }) {
  const rtl = lang === "ar";
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d")!;
  const css = getComputedStyle(document.documentElement);
  const family = { title: css.getPropertyValue("--title"), text: css.getPropertyValue("--text") };
  await Promise.all([`600 40px ${family.title}`, `400 40px ${family.text}`, `700 40px ${family.text}`].map((f) => document.fonts.load(f, "Aé أب")));
  const banner = await loadImage("/email/tete.jpg");
  // Une photo qui ne se charge pas n'empêche pas de créer la carte
  const photos = await Promise.all(meals.map((m) => (m.photo ? loadImage(sized(m.photo, 1000)).catch(() => null) : null)));

  c.direction = rtl ? "rtl" : "ltr";
  c.textBaseline = "alphabetic";
  const box = (x: number, y: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(rtl ? W - x - w : x, y, w, h); };
  const font = (size: number, weight = 400, kind: "title" | "text" = "text") => { c.font = `${weight} ${size}px ${family[kind]}`; };
  const write = (s: string, x: number, y: number, color = NAVY) => { c.textAlign = "start"; c.fillStyle = color; c.fillText(s, rtl ? W - x : x, y); };
  const wrap = (s: string, max: number) => {
    const lines: string[] = [];
    let line = "";
    for (const word of s.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && c.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
    }
    return [...lines, line];
  };

  box(0, 0, W, H, "#fff");
  const bannerH = Math.round(W * banner.height / banner.width * 0.95);
  c.drawImage(banner, 0, 0, banner.width, banner.height * 0.95, 0, 0, W, bannerH);
  box(0, bannerH, W, 190, NAVY);
  font(88, 600, "title"); write(t("La carte des repas"), SIDE, bannerH + 124, "#fff");

  const top = bannerH + 250, bottom = H - 120 - 60;
  const colW = (W - SIDE * 2 - GAP) / 2;
  /** Dessine une formule (ou la mesure seulement) et rend sa hauteur. */
  const meal = (i: number, x: number, y: number, size: number, paint: boolean) => {
    const from = y, m = meals[i];
    const put = (s: string, color?: string) => { if (paint) write(s, x, y, color); };
    font(size * 1.75, 600, "title"); y += size * 1.6; put(t(MEALS[i].title));
    const price = priceOf(m), photo = photos[i];
    y += size * 0.75;
    if (photo) {
      const h = size * 10.5, k = Math.max(colW / photo.naturalWidth, h / photo.naturalHeight), sw = colW / k, sh = h / k;
      if (paint) c.drawImage(photo, (photo.naturalWidth - sw) / 2, (photo.naturalHeight - sh) / 2, sw, sh, rtl ? W - x - colW : x, y, colW, h);
      y += h + size * 0.5;
    }
    const tagH = size * 2.1;
    font(size * 1.05, 700);
    const tag = price ? `${ltr(price)} ${t("TND")} ${t("par personne")}` : t("Prix sur demande");
    if (paint) { box(x, y, c.measureText(tag).width + size * 1.6, tagH, price ? AMBER : CREAM); write(tag, x + size * 0.8, y + tagH * 0.67); }
    y += tagH + size * 0.6;
    if (Number(m.min) > 1) { font(size * 0.9); y += size; put(t(`Dès ${m.min} personnes`), SLATE); y += size * 0.4; }
    const dishes = dishesOf(m);
    font(size);
    for (const d of dishes.length ? dishes : [t("Menu sur demande")]) {
      wrap(t(d), colW - size * 1.2).forEach((l, n) => {
        y += size * 1.5;
        if (paint) { if (n === 0 && dishes.length) box(x, y - size * 0.55, size * 0.4, size * 0.4, AMBER); write(l, x + (dishes.length ? size * 1.2 : 0), y); }
      });
      y += size * 0.25;
    }
    return y - from;
  };
  const rowGap = 70;
  let size = 36, rows = [0, 0];
  for (; size > 14; size -= 1) {
    rows = [0, 2].map((i) => Math.max(meal(i, 0, 0, size, false), meal(i + 1, 0, 0, size, false)));
    if (rows[0] + rows[1] + rowGap * 2 <= bottom - top) break;
  }
  MEALS.forEach((_, i) => meal(i, SIDE + (i % 2) * (colW + GAP), top + (i > 1 ? rows[0] + rowGap * 2 : 0), size, true));
  box(SIDE, top + rows[0] + rowGap, W - SIDE * 2, 3, NAVY);

  box(0, H - 120, W, 120, "#142039"); box(0, H - 120, W, 8, AMBER);
  const foot = [contact.address, ltr(contact.phone), ltr(new URL(__SITE_URL__).host)].join("   ·   ");
  let f = 30; do font(f); while (c.measureText(foot).width > W - SIDE * 2 && (f -= 2) > 14);
  c.textAlign = "center"; c.fillStyle = "#fff"; c.fillText(foot, W / 2, H - 46);
  await savePdf(canvas, `yakoo-carte-des-repas-${lang}.pdf`);
}
