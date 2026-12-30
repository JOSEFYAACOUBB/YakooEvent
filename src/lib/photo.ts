import type { Snapshot } from "./snapshot";

const phone = import.meta.env.SSR || window.innerWidth < 768;

/** Photos de l'équipe préparées à la publication (scripts/prerender.mjs). Une photo ajoutée depuis s'affiche telle quelle. */
const ready = (globalThis as { __YAKOO__?: Snapshot }).__YAKOO__?.photos ?? {};

/** Demande une photo à la taille utile quand l'hébergeur sait la redimensionner. */
export function sized(url: string, width: number): string {
  if (phone && width < 1100) width = Math.min(width, 640);
  const light = ready[url];
  if (light) return light[width <= 640 ? 640 : 1200] ?? url;
  if (url.includes("images.unsplash.com")) {
    const w = Number(/[?&]w=(\d+)/.exec(url)?.[1]);
    if (!w || w <= width) return url;
    return url.replace(/([?&]q=)\d+/, (_, k) => `${k}60`).replace(/([?&]w=)\d+/, `$1${width}`).replace(/([?&]h=)(\d+)/, (_, k, h) => k + Math.round((h * width) / w));
  }
  return url.replace("/upload/f_auto,q_auto/", `/upload/f_auto,q_auto,c_limit,w_${width}/`);
}
/** Photo qui remplit l'écran. */
export const wide = (url: string) => sized(url, phone ? 1100 : 1800);
export const isPhone = phone;
