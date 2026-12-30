import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { X } from "lucide-react";
import { createPortal } from "react-dom";
import { brand, type SiteLang, localPath, lookup } from "../../lib/i18n";
import { SITE_DEFAULTS, type SiteKey } from "../../lib/siteDefaults";

export const ContentContext = createContext<Record<string, string>>({});

type LangValue = { lang: SiteLang; setLang: (lang: SiteLang) => void; custom: Record<string, string> };
export const LangContext = createContext<LangValue>({ lang: "fr", setLang: () => {}, custom: {} });

/** t("texte français") donne le texte dans la langue du visiteur, ou le français s'il n'est pas traduit. */
export function useLang() {
  const { lang, setLang, custom } = useContext(LangContext);
  const t = useCallback((text: string, vars?: { x: string }) => {
    const out = lookup(lang, text, custom) ?? brand(text);
    return vars ? out.replace("{x}", () => vars.x) : out;
  }, [lang, custom]);
  /** Lien vers une page du site, dans la langue du visiteur. */
  const to = useCallback((path: string) => localPath(path, lang), [lang]);
  return { lang, setLang, t, to };
}

/** Texte ou image du site : la valeur enregistrée dans l'admin, sinon celle par défaut. */
export function useContent() {
  const saved = useContext(ContentContext);
  const { t } = useLang();
  return (key: SiteKey) => t(saved[key] || SITE_DEFAULTS[key]);
}

export const NAV_LINKS = [
  { label: "À propos",    href: "#apropos" },
  { label: "Activités",   href: "#activites" },
  { label: "Équipements", href: "#equipements" },
  { label: "Événements",  href: "#evenements" },
  { label: "Packs",       href: "#packs" },
  { label: "Contact",     href: "#contact" },
];

export const today = () => new Date().toISOString().slice(0, 10);

/** « DOMINO GÉANT » → « Domino géant » : un nom tout en capitales crie et se lit mal. */
export const calm = (title: string) => {
  const s = title.trim().replace(/\s+/g, " ");
  const rest = s.length > 4 && s === s.toUpperCase() ? s.slice(1).toLowerCase() : s.slice(1);
  return s.charAt(0).toUpperCase() + rest;
};

/** Bloque la page derrière une fenêtre, sans la faire bouger. (Bloquer <body> renvoyait les téléphones en haut.) */
let locks = 0;
export function lockScroll() {
  let held = true;
  locks++;
  document.documentElement.classList.add("locked");
  return () => {
    if (held && !--locks) document.documentElement.classList.remove("locked");
    held = false;
  };
}

export function Modal({ onClose, label, wide, photo, children }: { onClose: () => void; label: string; wide?: boolean; photo?: boolean; children: React.ReactNode }) {
  const { t } = useLang();
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const unlock = lockScroll();
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab" || !box.current) return;
      const items = [...box.current.querySelectorAll<HTMLElement>("a[href], button:not(:disabled), input, select, textarea")];
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
      before?.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(
    <div className="site">
      <div className="modal" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
        <div ref={box} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className={`modal-box ${wide ? "is-wide" : photo ? "is-photo" : ""}`}>
          <button type="button" className="modal-x" onClick={onClose} aria-label={t("Fermer")}><X size={22} /></button>
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}

export function Pagination({ page, total, onChange }: { page: number; total: number; onChange: (page: number) => void }) {
  const { t } = useLang();
  if (total <= 1) return null;
  return (
    <nav className="pages" aria-label={t("Pages")}>
      <button type="button" onClick={() => onChange(page - 1)} disabled={page === 1}>{t("Précédent")}</button>
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
        <button type="button" key={n} onClick={() => onChange(n)} aria-current={n === page ? "page" : undefined}>{n}</button>
      ))}
      <button type="button" onClick={() => onChange(page + 1)} disabled={page === total}>{t("Suivant")}</button>
    </nav>
  );
}

export const scrollToSection = (id: string) =>
  setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" }), 50);
