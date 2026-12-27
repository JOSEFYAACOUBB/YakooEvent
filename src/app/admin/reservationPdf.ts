import { supabase } from "../../supabaseClient";
import { SITE_DEFAULTS } from "../../lib/siteDefaults";
import { lookup, parseCustom, type SiteLang } from "../../lib/i18n";
import type { Reservation, ReservationStatus } from "./shared";

/*
 * Fiche de réservation en PDF (une page A4), dans la langue du client.
 * La page est dessinée par le navigateur, avec les polices du site : c'est ce qui permet
 * d'écrire l'arabe correctement. Elle est ensuite placée telle quelle dans un fichier PDF.
 */
const W = 1654, H = 2339, SIDE = 120; // A4 à 200 points par pouce
const NAVY = "#1B2A4A", SLATE = "#56637F", AMBER = "#F5A623", LINE = "#D9DEE8";

const TEXTS: Record<SiteLang, {
  titles: Record<ReservationStatus, string>; ref: string; issued: string; date: string; people: string; client: string; phone: string; email: string;
  what: string; details: string; arrival: string; agree: string; signClient: string; signTeam: string; signDate: string; signHere: string; locale: string;
}> = {
  fr: {
    titles: { "Confirmée": "Réservation confirmée", "En attente": "Demande de réservation", "Annulée": "Réservation annulée" },
    ref: "Référence", issued: "Fiche créée le", date: "Date", people: "Personnes", client: "Client", phone: "Téléphone", email: "Email", what: "Au programme", details: "Détails", arrival: "Heure d'arrivée",
    agree: "En signant, les deux parties confirment les informations ci-dessus.", signClient: "Le client", signTeam: "Pour Yakoo Events", signDate: "Date :", signHere: "Nom et signature", locale: "fr-FR",
  },
  en: {
    titles: { "Confirmée": "Booking confirmed", "En attente": "Booking request", "Annulée": "Booking cancelled" },
    ref: "Reference", issued: "Issued on", date: "Date", people: "People", client: "Customer", phone: "Phone", email: "Email", what: "On the programme", details: "Details", arrival: "Arrival time",
    agree: "By signing, both parties confirm the information above.", signClient: "The customer", signTeam: "For Yakoo Events", signDate: "Date:", signHere: "Name and signature", locale: "en-GB",
  },
  ar: {
    titles: { "Confirmée": "حجز مؤكد", "En attente": "طلب حجز", "Annulée": "حجز ملغى" },
    ref: "المرجع", issued: "حررت يوم", date: "التاريخ", people: "عدد الأشخاص", client: "الحريف", phone: "الهاتف", email: "البريد الإلكتروني", what: "في البرنامج", details: "التفاصيل", arrival: "وقت الوصول",
    agree: "بالتوقيع، يؤكد الطرفان المعلومات الواردة أعلاه.", signClient: "الحريف", signTeam: "عن Yakoo Events", signDate: "التاريخ:", signHere: "الاسم والتوقيع", locale: "ar-TN",
  },
};

/** Un numéro ou une adresse email se lit de gauche à droite, même dans un texte arabe. */
const ltr = (s: string) => `\u2066${s}\u2069`;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(src));
    img.src = src;
  });
}

async function draw(r: Reservation): Promise<HTMLCanvasElement> {
  const lang: SiteLang = { arabe: "ar", anglais: "en" }[/Langue du client : (arabe|anglais)/.exec(r.pack)?.[1] ?? ""] as SiteLang ?? "fr";
  const t = TEXTS[lang], rtl = lang === "ar";
  const { data } = await supabase.from("site_content").select("key_name, content_value").in("key_name", ["footer_phone", "footer_address", "i18n_ar", "i18n_en"]);
  const saved = Object.fromEntries((data ?? []).map((x) => [x.key_name, x.content_value as string]));
  const words = lang === "fr" ? {} : parseCustom(saved[`i18n_${lang}`]);
  const local = (s: string) => lookup(lang, s, words) ?? s;

  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d")!;
  const css = getComputedStyle(document.documentElement);
  const family = { title: css.getPropertyValue("--title"), text: css.getPropertyValue("--text") };
  const sample = "Aé أب";
  await Promise.all([`600 40px ${family.title}`, `400 40px ${family.text}`, `700 40px ${family.text}`].map((f) => document.fonts.load(f, sample)));
  const banner = await loadImage("/email/tete.jpg");

  c.direction = rtl ? "rtl" : "ltr";
  c.textAlign = "start";
  c.textBaseline = "alphabetic";
  /** x compté depuis le bord où la lecture commence */
  const at = (x: number) => rtl ? W - x : x;
  const box = (x: number, y: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(rtl ? W - x - w : x, y, w, h); };
  const font = (size: number, weight = 400, kind: "title" | "text" = "text") => { c.font = `${weight} ${size}px ${family[kind]}`; };
  const write = (s: string, x: number, y: number, color = NAVY) => { c.fillStyle = color; c.fillText(s, at(x), y); };
  const fit = (s: string, max: number, size: number, weight: number, kind: "title" | "text" = "text") => {
    do font(size, weight, kind); while (c.measureText(s).width > max && (size -= 2) > 20);
  };
  const wrap = (s: string, max: number) => s.split("\n").flatMap((part) => {
    const lines: string[] = [];
    let line = "";
    for (const word of part.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (line && c.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
    }
    return [...lines, line];
  });

  box(0, 0, W, H, "#fff");
  const bannerH = Math.round(W * banner.height / banner.width * 0.95);
  c.drawImage(banner, 0, 0, banner.width, banner.height * 0.95, 0, 0, W, bannerH);
  box(0, bannerH, W, 190, NAVY);
  fit(t.titles[r.status], 950, 84, 600, "title");
  write(t.titles[r.status], SIDE, bannerH + 122, "#fff");
  // Référence et date de création, de l'autre côté
  c.textAlign = "end";
  font(28); write(`${t.ref} ${ltr(r.id.slice(0, 8).toUpperCase())}`, W - SIDE, bannerH + 86, "#D5DBE8");
  write(`${t.issued} ${ltr(new Date().toLocaleDateString("fr-FR"))}`, W - SIDE, bannerH + 130, "#D5DBE8");
  c.textAlign = "start";

  // Date et nombre de personnes : ce que l'on cherche en premier
  let y = bannerH + 250;
  const day = r.day ? new Date(r.day + "T12:00:00").toLocaleDateString(t.locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "";
  box(SIDE, y, W - SIDE * 2, 170, "#FFF1D6"); box(SIDE, y, 12, 170, AMBER);
  font(28); write(t.date, SIDE + 50, y + 58, "#6B4A0A");
  fit(day, 860, 50, 700); write(day.charAt(0).toUpperCase() + day.slice(1), SIDE + 50, y + 124);
  if (!r.rentalOnly && r.persons) {
    font(28); write(t.people, 1130, y + 58, "#6B4A0A");
    font(50, 700); write(String(r.persons), 1130, y + 124);
  }
  y += 170 + 66;

  const signTop = 1800;
  const details = r.pack.replace(/^Détails : /, "").replace(/\s*Langue du client : (arabe|anglais)\.?/, "").replace(/ Message client : /, "\n").replace(/ \| /g, "\n").trim();
  const rows: [string, string][] = [
    [t.client, r.client], [t.phone, r.phone && ltr(r.phone)], [t.email, r.email && ltr(r.email)],
    [t.arrival, r.arrival && ltr(r.arrival)],
    [t.what, r.activity.split(", ").filter(Boolean).map(local).join(rtl ? "، " : ", ")], [t.details, details],
  ];
  const shown = rows.filter(([, v]) => v);
  // Beaucoup de détails : le texte rétrécit jusqu'à tenir au-dessus des signatures
  let size = 34, laid: string[][] = [];
  for (; size >= 16; size -= 2) {
    font(size, 700);
    laid = shown.map(([, v]) => wrap(v, W - SIDE * 2 - 380));
    if (laid.reduce((n, l) => n + l.length * size * 1.45 + size * 1.3, 0) <= signTop - 60 - y) break;
  }
  shown.forEach(([label], i) => {
    font(Math.min(size, 30)); write(label, SIDE, y, SLATE);
    font(size, 700);
    laid[i].forEach((line, n) => write(line, SIDE + 380, y + n * size * 1.45));
    y += (laid[i].length - 1) * size * 1.45 + size * 0.8;
    box(SIDE, y, W - SIDE * 2, 2, LINE);
    y += size * 1.95;
  });

  if (r.status !== "Annulée") {
    font(28); write(t.agree, SIDE, signTop, SLATE);
    const w = (W - SIDE * 2 - 60) / 2, h = 300, top = signTop + 34;
    [t.signClient, t.signTeam].forEach((who, i) => {
      const x = SIDE + i * (w + 60);
      c.strokeStyle = NAVY; c.lineWidth = 3;
      c.strokeRect(rtl ? W - x - w : x, top, w, h);
      font(32, 700); write(who, x + 30, top + 54);
      font(26); write(t.signHere, x + 30, top + 94, SLATE);
      write(t.signDate, x + 30, top + h - 30, SLATE);
      const from = x + 45 + c.measureText(t.signDate).width;
      box(from, top + h - 28, 240, 2, SLATE);
    });
  }

  box(0, H - 120, W, 120, "#142039"); box(0, H - 120, W, 8, AMBER);
  const foot = [local(saved.footer_address || SITE_DEFAULTS.footer_address), ltr(saved.footer_phone || SITE_DEFAULTS.footer_phone), ltr(new URL(__SITE_URL__).host)].join("   ·   ");
  c.textAlign = "center"; fit(foot, W - SIDE * 2, 28, 400); c.fillStyle = "#fff"; c.fillText(foot, W / 2, H - 46);
  return canvas;
}

/** Fichier PDF d'une seule page A4 contenant l'image donnée. */
export function pdfFromJpeg(jpeg: Uint8Array, width: number, height: number): Blob {
  const encode = (s: string) => new TextEncoder().encode(s);
  const page = "q 595.28 0 0 841.89 0 0 cm /Im0 Do Q";
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const add = (data: string | Uint8Array) => { const b = typeof data === "string" ? encode(data) : data; parts.push(b); length += b.length; };
  const object = (n: number, ...body: (string | Uint8Array)[]) => { offsets[n] = length; add(`${n} 0 obj\n`); body.forEach(add); add("\nendobj\n"); };
  add("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>");
  object(4, `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, "\nendstream");
  object(5, `<< /Length ${page.length} >>\nstream\n${page}\nendstream`);
  const start = length;
  add(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

export async function downloadReservationPdf(r: Reservation) {
  const canvas = await draw(r);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.93));
  if (!blob) throw new Error("image");
  const url = URL.createObjectURL(pdfFromJpeg(new Uint8Array(await blob.arrayBuffer()), canvas.width, canvas.height));
  const link = document.createElement("a");
  link.href = url;
  link.download = `reservation-${r.client.trim().replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 40)}-${r.day}.pdf`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
