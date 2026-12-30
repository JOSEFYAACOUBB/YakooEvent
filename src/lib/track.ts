import { api } from "./api";

type Kind = "visit" | "lang" | "device" | "source" | "page" | "click" | "activity" | "pack";

const local = import.meta.env.SSR || /^(localhost|127\.|\[::1\])/.test(window.location.hostname);
const read = (key: string) => { try { return sessionStorage.getItem(key); } catch { return null; } };
/** Ni nos essais en local, ni l'équipe connectée à l'administration ne sont comptés. */
const ignored = () => {
  if (local && !read("yakoo-stats-test")) return true;
  try { return Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k)); } catch { return false; }
};

/** Ajoute 1 à un total du jour. Rien n'est enregistré sur le visiteur lui-même. */
export function track(kind: Kind, label = "") {
  if (ignored()) return;
  api.rpc("track", { p_kind: kind, p_label: label }).then(() => {}, () => {});
}

const SOURCES: [RegExp, string][] = [
  [/google\./, "Google"], [/facebook|fb\./, "Facebook"], [/instagram/, "Instagram"], [/whatsapp|wa\.me/, "WhatsApp"],
  [/tiktok/, "TikTok"], [/youtu/, "YouTube"],
];
function source() {
  const asked = new URLSearchParams(window.location.search);
  let from = asked.get("utm_source") || "";
  if (!from && document.referrer) {
    const host = new URL(document.referrer).hostname;
    if (host !== window.location.hostname) from = host;
  }
  if (!from) return asked.has("fbclid") ? "Facebook" : "Direct";
  return SOURCES.find(([test]) => test.test(from.toLowerCase()))?.[1] ?? "Autre site";
}

/** Une visite par onglet, puis une ligne par page vue. */
export function trackPage(page: string, lang: string) {
  track("page", page);
  if (read("yakoo-visit")) return;
  try { sessionStorage.setItem("yakoo-visit", "1"); } catch { return; }
  track("visit");
  track("source", source());
  track("lang", lang);
  track("device", window.matchMedia("(max-width: 767px)").matches ? "Téléphone" : "Ordinateur");
}
