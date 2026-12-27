/** @jsxImportSource ./i18n */
import { BarChart2, BookOpen, Box, CalendarCheck, CalendarDays, CircleHelp, ClipboardList, FileEdit, Images, LayoutDashboard, LogOut, Mail, MessageSquare, Package, Settings, Target, UserCog, Wallet, X, type LucideIcon } from "lucide-react";
import logo from "../../photos/logo-crop.png";
import { type Page, useLang } from "./shared";

// Pages prêtes mais pas encore dans le menu : sponsors, tasks, tickets, loyalty, services, social
const GROUPS: { title: string; items: [LucideIcon, string, Page][] }[] = [
  { title: "Au quotidien", items: [
    [LayoutDashboard, "Tableau de bord", "dashboard"], [CalendarCheck, "Réservations", "reservations"], [CalendarDays, "Calendrier", "calendar"],
    [Mail, "Messages", "messages"], [MessageSquare, "Avis clients", "reviews"],
  ] },
  { title: "Sur le site", items: [
    [Target, "Activités", "activities"], [Package, "Packs & Tarifs", "packs"], [Images, "Galerie photo", "gallery"], [ClipboardList, "Options de réservation", "booking"],
    [CircleHelp, "Questions fréquentes", "faq"], [FileEdit, "Contenu du site", "content"],
  ] },
  { title: "Gestion", items: [
    [Box, "Matériel", "materiel"], [Wallet, "Finances", "finances"], [BookOpen, "Contacts", "contacts"], [BarChart2, "Statistiques", "stats"],
    [UserCog, "Équipe", "users"], [Settings, "Paramètres", "settings"],
  ] },
];

export default function Sidebar({ activePage, counts, onNavigate, onLogout, isOpen, onClose }: {
  activePage: Page; counts: Partial<Record<Page, number>>; onNavigate: (p: Page) => void; onLogout: () => void; isOpen: boolean; onClose: () => void;
}) {
  const { tr } = useLang();
  return (
    <>
      {isOpen && <div className="side-shade lg:hidden" onClick={onClose} />}
      <aside className={`side ${isOpen ? "open" : ""}`}>
        <div className="side-logo">
          <img src={logo} alt="Yakoo Events" />
          <button onClick={onClose} aria-label="Fermer le menu" className="a-btn btn-icon lg-hide" style={{ color: "#1B2A4A" }}><X size={20} /></button>
        </div>
        <nav aria-label="Administration">
          {GROUPS.map(g => (
            <div key={g.title}>
              <div className="side-group">{g.title}</div>
              {g.items.map(([Icon, label, page]) => (
                <button key={page} className="side-link" aria-current={activePage === page ? "page" : undefined} onClick={() => { onNavigate(page); onClose(); }}>
                  <Icon size={18} aria-hidden="true" /><span>{label}</span>
                  {!!counts[page] && <span className="count">{counts[page]}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-end">
          <svg className="peaks" viewBox="0 0 248 44" preserveAspectRatio="none" aria-hidden="true"><path d="M0 44 V28 L34 12 L52 22 L92 2 L118 24 L150 14 L186 34 L214 18 L248 30 V44 Z" fill="#142039" /></svg>
          <button onClick={onLogout} className="side-link"><LogOut size={18} aria-hidden="true" /><span>{tr("Déconnexion")}</span></button>
        </div>
      </aside>
    </>
  );
}
