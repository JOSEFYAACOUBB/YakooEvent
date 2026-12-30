/** Demande une photo à la taille utile quand l'hébergeur sait la redimensionner. */
export function sized(url: string, width: number): string {
  if (url.includes("images.unsplash.com")) {
    const w = Number(/[?&]w=(\d+)/.exec(url)?.[1]);
    if (!w || w <= width) return url;
    return url.replace(/([?&]w=)\d+/, `$1${width}`).replace(/([?&]h=)(\d+)/, (_, k, h) => k + Math.round((h * width) / w));
  }
  return url.replace("/upload/f_auto,q_auto/", `/upload/f_auto,q_auto,c_limit,w_${width}/`);
}
const phone = import.meta.env.SSR || window.innerWidth < 768;
/** Photo qui remplit l'écran. */
export const wide = (url: string) => sized(url, phone ? 1100 : 1800);
export const isPhone = phone;
