import logo from "../../photos/logo-crop.png";
import { jpegOf, loadImage, savePages, type PdfPage } from "../../lib/pdf";
import { adminLang, tr } from "./i18n";

/*
 * Listes et statistiques en PDF : une ou plusieurs pages A4, dans la langue de l'administration.
 * Les pages sont dessinées par le navigateur, avec les polices du site (voir reservationPdf.ts).
 */
const W = 1240, H = 1754, SIDE = 70; // A4 à 150 points par pouce
const NAVY = "#1B2A4A", SLATE = "#56637F", AMBER = "#F5A623", LINE = "#D9DEE8";

export type PdfChart = { title: string; labels: string[]; series: { name: string; color: string; values: number[] }[] };
export type PdfTable = { title?: string; columns: { label: string; width: number; end?: boolean }[]; rows: (string | number)[][] };
export type PdfDoc = { name: string; title: string; note?: string; totals?: [string, string | number][]; charts?: PdfChart[]; tables?: PdfTable[] };

/** Nombre, date ou téléphone : se lit de gauche à droite, même dans une page arabe. */
const show = (v: string | number) => { const s = typeof v === "number" ? v.toLocaleString("fr-FR") : v; return /^[\d+\-(][\d\s.,/+()-]*$/.test(s) ? `\u2066${s}\u2069` : s; };

export async function downloadListPdf(doc: PdfDoc) {
  const rtl = adminLang() === "ar";
  const css = getComputedStyle(document.documentElement);
  const family = { title: css.getPropertyValue("--title"), text: css.getPropertyValue("--text") };
  await Promise.all([`600 30px ${family.title}`, `400 20px ${family.text}`, `700 20px ${family.text}`].map(f => document.fonts.load(f, "Aé أب")));
  const mark = await loadImage(logo);

  const sheets: HTMLCanvasElement[] = [];
  let c!: CanvasRenderingContext2D, y = 0;
  const bottom = H - 100;
  const font = (size: number, weight = 400, kind: "title" | "text" = "text") => { c.font = `${weight} ${size}px ${family[kind]}`; };
  const box = (x: number, top: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(rtl ? W - x - w : x, top, w, h); };
  const write = (s: string, x: number, top: number, color = NAVY, align: "start" | "end" | "center" = "start") => { c.textAlign = align; c.fillStyle = color; c.fillText(s, rtl ? W - x : x, top); };
  const page = () => {
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    c = canvas.getContext("2d")!;
    c.direction = rtl ? "rtl" : "ltr";
    box(0, 0, W, H, "#fff");
    const h = 74, w = h * mark.naturalWidth / mark.naturalHeight;
    c.drawImage(mark, rtl ? W - SIDE - w : SIDE, 34, w, h);
    font(34, 600, "title"); write(tr(doc.title), W - SIDE, 74, NAVY, "end");
    font(18); write([doc.note && tr(doc.note), show(new Date().toLocaleDateString("fr-FR"))].filter(Boolean).join("  ·  "), W - SIDE, 104, SLATE, "end");
    box(SIDE, 128, W - SIDE * 2, 5, AMBER);
    sheets.push(canvas);
    y = 170;
  };
  const room = (h: number) => { if (y + h > bottom) page(); };
  const heading = (s: string) => { font(26, 600, "title"); write(tr(s), SIDE, y + 24); y += 46; };
  const wrap = (s: string, max: number, most = 3) => {
    const lines: string[] = [];
    let line = "";
    for (let word of s.replace(/\s+/g, " ").trim().split(" ")) {
      while (c.measureText(word).width > max && word.length > 1) {
        let cut = word.length;
        while (cut > 1 && c.measureText(word.slice(0, cut)).width > max) cut--;
        if (line) { lines.push(line); line = ""; }
        lines.push(word.slice(0, cut)); word = word.slice(cut);
      }
      const next = line ? `${line} ${word}` : word;
      if (line && c.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
    }
    lines.push(line);
    return lines.length > most ? [...lines.slice(0, most - 1), lines[most - 1].slice(0, -1) + "…"] : lines;
  };

  page();
  if (doc.totals?.length) {
    const w = (W - SIDE * 2) / doc.totals.length;
    box(SIDE, y, W - SIDE * 2, 104, "#FFF1D6");
    doc.totals.forEach(([label, value], i) => {
      font(17); write(tr(label), SIDE + i * w + 22, y + 36, SLATE);
      font(29, 700); write(tr(show(value)), SIDE + i * w + 22, y + 78);
    });
    y += 148;
  }

  for (const chart of doc.charts ?? []) {
    room(330);
    heading(chart.title);
    if (chart.series.length > 1) {
      let x = SIDE;
      for (const s of chart.series) { font(17); box(x, y - 4, 15, 15, s.color); write(tr(s.name), x + 24, y + 10, SLATE); x += c.measureText(tr(s.name)).width + 60; }
      y += 26;
    }
    const values = chart.series.flatMap(s => s.values), high = Math.max(1, ...values), low = Math.min(0, ...values);
    const top = y + 24, tall = 180, k = tall / (high - low), zero = top + high * k, slot = (W - SIDE * 2) / chart.labels.length;
    const bar = Math.min(46, (slot * 0.72) / chart.series.length);
    box(SIDE, zero, W - SIDE * 2, 1.5, "#AEB7C8");
    chart.labels.forEach((label, i) => {
      const mid = SIDE + (i + 0.5) * slot;
      chart.series.forEach((s, n) => {
        const v = s.values[i], x = mid - (bar * chart.series.length) / 2 + n * bar;
        if (!v) return;
        box(x + 1, v > 0 ? zero - v * k : zero, bar - 2, Math.abs(v) * k, s.color);
        font(chart.series.length > 1 ? 13 : 16, 700);
        write(show(Math.round(v)), x + bar / 2, v > 0 ? zero - v * k - 7 : zero - v * k + 18, NAVY, "center");
      });
      font(16); write(label, mid, top + tall + (low < 0 ? 44 : 26), SLATE, "center");
    });
    y = top + tall + (low < 0 ? 84 : 66);
  }

  for (const table of doc.tables ?? []) {
    const sum = table.columns.reduce((n, col) => n + col.width, 0), unit = (W - SIDE * 2) / sum, pad = 10;
    const cells = table.columns.map((col, i) => ({ ...col, x: SIDE + table.columns.slice(0, i).reduce((n, q) => n + q.width, 0) * unit, w: col.width * unit }));
    const put = (s: string, col: typeof cells[number], top: number, color: string) => write(s, col.end ? col.x + col.w - pad : col.x + pad, top, color, col.end ? "end" : "start");
    const head = () => { box(SIDE, y, W - SIDE * 2, 42, NAVY); font(17, 700); cells.forEach(col => put(tr(col.label), col, y + 27, "#fff")); y += 42; };
    room(150);
    if (table.title) heading(table.title);
    head();
    table.rows.forEach((row, n) => {
      font(17);
      const lines = row.map((v, i) => wrap(show(v), cells[i].w - pad * 2));
      const h = Math.max(...lines.map(l => l.length)) * 24 + 18;
      if (y + h > bottom) { page(); head(); font(17); }
      if (n % 2) box(SIDE, y, W - SIDE * 2, h, "#F6F7FA");
      lines.forEach((l, i) => l.forEach((s, q) => put(s, cells[i], y + 27 + q * 24, NAVY)));
      y += h;
      box(SIDE, y - 1, W - SIDE * 2, 1, LINE);
    });
    y += 44;
  }

  const pages: PdfPage[] = [];
  for (const [i, canvas] of sheets.entries()) {
    c = canvas.getContext("2d")!;
    box(SIDE, H - 70, W - SIDE * 2, 1.5, LINE);
    font(16); write("Yakoo Events", SIDE, H - 38, SLATE); write(`\u2066${i + 1} / ${sheets.length}\u2069`, W - SIDE, H - 38, SLATE, "end");
    pages.push(await jpegOf(canvas));
  }
  savePages(pages, `${doc.name}-${new Date().toISOString().slice(0, 10)}.pdf`);
}
