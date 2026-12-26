import { supabase } from "../supabaseClient";

export type ImageFolder = "activities" | "materiels" | "site" | "gallery";

/** Réduit une photo avant l'envoi (WebP, 1600 px maximum). */
async function compressImage(file: File, maxSize = 1600, quality = 0.82): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => { throw new Error("Ce fichier n'est pas une image lisible."); });
    const ratio = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * ratio);
    canvas.height = Math.round(img.naturalHeight * ratio);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) =>
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error("Compression impossible."))), "image/webp", quality));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Envoie un fichier, ou une image déjà en ligne (URL), et renvoie son adresse Cloudinary. */
async function sendToCloudinary(file: Blob | string, folder: ImageFolder): Promise<string> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Session expirée, reconnectez-vous.");

  const signed = await fetch(`/api/cloudinary-signature?folder=${folder}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${data.session.access_token}` },
  });
  const signature = await signed.json().catch(() => null);
  if (!signed.ok || !signature) throw new Error(signature?.error ?? "Le service d'envoi de photos ne répond pas.");

  const form = new FormData();
  Object.entries(signature.fields as Record<string, string>).forEach(([k, v]) => form.append(k, v));
  form.append("file", file);
  const uploaded = await fetch(`https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`, { method: "POST", body: form });
  const result = await uploaded.json().catch(() => null);
  if (!uploaded.ok || !result?.secure_url) throw new Error(result?.error?.message ?? "Cloudinary a refusé la photo.");

  // f_auto,q_auto : Cloudinary choisit le format et la qualité selon le navigateur
  return result.secure_url.replace("/upload/", "/upload/f_auto,q_auto/");
}

export async function uploadImage(file: File, folder: ImageFolder): Promise<string> {
  return sendToCloudinary(await compressImage(file), folder);
}

/**
 * Copie sur Cloudinary les photos encore stockées sur Supabase et met à jour la
 * base. Les originaux restent en place. Peut être relancé : seules les photos
 * restantes sont traitées.
 */
export async function transferOldImages(onProgress: (done: number, total: number) => void) {
  const isOld = (url: unknown): url is string => typeof url === "string" && url.includes("/storage/v1/object/public/");
  const [activities, materiels, content] = await Promise.all([
    supabase.from("activities").select("id, image_url"),
    supabase.from("materiels").select("id, image"),
    supabase.from("site_content").select("id, content_value"),
  ]);
  const failed = activities.error ?? materiels.error ?? content.error;
  if (failed) throw new Error(failed.message);

  const jobs = [
    ...(activities.data ?? []).map(r => ({ table: "activities", column: "image_url", id: r.id, url: r.image_url, folder: "activities" as const })),
    ...(materiels.data ?? []).map(r => ({ table: "materiels", column: "image", id: r.id, url: r.image, folder: "materiels" as const })),
    ...(content.data ?? []).map(r => ({ table: "site_content", column: "content_value", id: r.id, url: r.content_value, folder: "site" as const })),
  ].filter(j => isOld(j.url));

  const errors: string[] = [];
  for (const [i, job] of jobs.entries()) {
    try {
      const url = await sendToCloudinary(job.url, job.folder);
      const { error } = await supabase.from(job.table).update({ [job.column]: url }).eq("id", job.id);
      if (error) throw new Error(error.message);
    } catch (e: any) {
      errors.push(e.message);
    }
    onProgress(i + 1, jobs.length);
  }
  return { total: jobs.length, errors };
}
