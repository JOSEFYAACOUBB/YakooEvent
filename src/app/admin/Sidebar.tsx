/** @jsxImportSource ./i18n */
import { LogOut, X } from "lucide-react";
import logo from "../../photos/logo-crop.png";
import { SECTIONS, sectionOf } from "./nav";
import { type Page, pageTitles, useLang } from "./shared";

type Counts = Partial<Record<Page, number>>;

export default function Sidebar({ activePage, counts, onNavigate, onLogout, isOpen, onClose }: {
  activePage: Page; counts: Counts; onNavigate: (p: Page) => void; onLogout: () => void; isOpen: boolean; onClose: () => void;
}) {
  const { tr } = useLang();
  const current = sectionOf(activePage);
  return (
    <>
      {isOpen && <div className="side-shade lg:hidden" onClick={onClose} />}
      <aside className={`side ${isOpen ? "open" : ""}`}>
        <div className="side-logo">
          <img src={logo} alt="Yakoo Events" />
          <button onClick={onClose} aria-label="Fermer le menu" className="a-btn btn-icon lg-hide" style={{ color: "#1B2A4A" }}><X size={20} /></button>
        </div>
        <nav aria-label="Administration">
          {SECTIONS.map(({ title, icon: Icon, pages }) => {
            const n = pages.reduce((sum, p) => sum + (counts[p] ?? 0), 0);
            return (
              <button key={title} className="side-link" aria-current={current?.title === title ? "page" : undefined} onClick={() => { onNavigate(pages[0]); onClose(); }}>
                <Icon size={20} aria-hidden="true" /><span>{title}</span>
                {n > 0 && <span className="count">{n}</span>}
              </button>
            );
          })}
        </nav>
        <div className="side-end">
          <svg className="peaks" viewBox="0 0 248 44" preserveAspectRatio="none" aria-hidden="true"><path d="M0 44 V28 L34 12 L52 22 L92 2 L118 24 L150 14 L186 34 L214 18 L248 30 V44 Z" fill="#142039" /></svg>
          <button onClick={onLogout} className="side-link"><LogOut size={18} aria-hidden="true" /><span>{tr("Déconnexion")}</span></button>
        </div>
      </aside>
    </>
  );
}

/** Onglets : les autres pages de la même rubrique. */
export function SectionTabs({ page, counts, onNavigate }: { page: Page; counts: Counts; onNavigate: (p: Page) => void }) {
  const section = sectionOf(page);
  if (!section || section.pages.length < 2) return null;
  return (
    <nav className="sec-tabs" aria-label={section.title}>
      {section.pages.map(p => <button key={p} aria-current={p === page ? "page" : undefined} onClick={() => onNavigate(p)}><span>{pageTitles[p]}</span>{!!counts[p] && <b>{counts[p]}</b>}</button>)}
    </nav>
  );
}
