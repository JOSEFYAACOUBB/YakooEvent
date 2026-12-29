export function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(src));
    // Photo d'un autre site : sans cela, la page dessinée ne pourrait plus être enregistrée
    if (src.startsWith("http")) img.crossOrigin = "anonymous";
    img.src = src;
  });
}

export type PdfPage = { jpeg: Uint8Array; width: number; height: number };

/** Fichier PDF : une page A4 par image. */
export function pdfFromPages(pages: PdfPage[]): Blob {
  const encode = (s: string) => new TextEncoder().encode(s);
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const add = (data: string | Uint8Array) => { const b = typeof data === "string" ? encode(data) : data; parts.push(b); length += b.length; };
  const object = (n: number, ...body: (string | Uint8Array)[]) => { offsets[n] = length; add(`${n} 0 obj\n`); body.forEach(add); add("\nendobj\n"); };
  const draw = "q 595.28 0 0 841.89 0 0 cm /Im0 Do Q";
  add("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(" ")}] /Count ${pages.length} >>`);
  object(3, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
  pages.forEach(({ jpeg, width, height }, i) => {
    object(4 + i * 2, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 ${5 + i * 2} 0 R >> >> /Contents 3 0 R >>`);
    object(5 + i * 2, `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, "\nendstream");
  });
  const start = length;
  add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n${offsets.slice(1).map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

export async function jpegOf(canvas: HTMLCanvasElement): Promise<PdfPage> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.93));
  if (!blob) throw new Error("image");
  return { jpeg: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height };
}

export function savePages(pages: PdfPage[], name: string) {
  const url = URL.createObjectURL(pdfFromPages(pages));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Télécharge un dessin de page A4 sous forme de PDF. */
export const savePdf = async (canvas: HTMLCanvasElement, name: string) => savePages([await jpegOf(canvas)], name);
