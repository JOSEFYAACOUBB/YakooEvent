/** Numéro au format attendu par WhatsApp : un numéro local à 8 chiffres est tunisien. */
export function waNumber(phone: string) {
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  return digits.length === 8 ? "216" + digits : digits;
}
export const waUrl = (phone: string, text: string) => `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(text)}`;
