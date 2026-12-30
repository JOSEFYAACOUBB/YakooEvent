import { createRoot } from "react-dom/client";
import { splitPath } from "./lib/i18n";
import { PAGES } from "./pages";

/**
 * La page déjà écrite s'affiche d'abord ; le code prend le relais ensuite.
 * On attend le signal du navigateur, ou 1,5 s au plus (un onglet caché n'affiche rien).
 */
const painted = () => new Promise<void>((done) => {
  setTimeout(done, 1500);
  try {
    new PerformanceObserver((list) => {
      if (list.getEntriesByName("first-contentful-paint").length) setTimeout(done);
    }).observe({ type: "paint", buffered: true });
  } catch { done(); }
});

async function start() {
  const { page } = splitPath(window.location.pathname);
  // Chargée à part : les visiteurs du site ne téléchargent pas l'administration
  const load = /^\/benyaacoub(\/|$)/.test(page) ? () => import("./app/AdminRoute").then((m) => m.default) : PAGES[page];
  if (!load) { window.location.replace("/"); return; }
  const root = document.getElementById("root")!;
  const written = !!root.firstChild;
  const [Page] = await Promise.all([load(), written && !document.documentElement.classList.contains("wait") && painted()]);
  // La page arrive déjà écrite (scripts/prerender.mjs) : React la remplace d'un coup, sans écran vide
  if (written) document.documentElement.classList.add("ready"); // le titre a déjà fait son entrée
  createRoot(root).render(<Page />);
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove("wait")));
}
start();
