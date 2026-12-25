import { ExternalLink, Menu, RefreshCw } from "lucide-react";
import { type Page, pageTitles } from "./shared";

export default function Header({ page, refreshing, onRefresh, onToggleSidebar }: { page: Page; refreshing: boolean; onRefresh: () => void; onToggleSidebar: () => void }) {
  return (
    <header className="adm-head">
      <button onClick={onToggleSidebar} className="a-btn btn-icon lg-hide" aria-label="Ouvrir le menu"><Menu size={22} /></button>
      <h1>{pageTitles[page]}</h1>
      <button onClick={onRefresh} disabled={refreshing} className="a-btn a-btn-line btn-icon" aria-label="Actualiser" title="Actualiser"><RefreshCw size={17} className={refreshing ? "animate-spin" : ""} /></button>
      <a href="/" target="_blank" rel="noopener" className="a-btn a-btn-line to-site" aria-label="Voir le site"><ExternalLink size={17} /><span>Voir le site</span></a>
    </header>
  );
}
