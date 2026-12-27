/** @jsxImportSource ./i18n */
import { ExternalLink, Menu, RefreshCw } from "lucide-react";
import { LangFlag } from "../site/LangFlag";
import { type Page, pageTitles, useLang } from "./shared";

export default function Header({ page, refreshing, onRefresh, onToggleSidebar }: { page: Page; refreshing: boolean; onRefresh: () => void; onToggleSidebar: () => void }) {
  const { lang, setLang } = useLang();
  const other = lang === "fr" ? { code: "ar", name: "العربية" } as const : { code: "fr", name: "Français" } as const;
  return (
    <header className="adm-head">
      <button onClick={onToggleSidebar} className="a-btn btn-icon lg-hide" aria-label="Ouvrir le menu"><Menu size={22} /></button>
      <h1>{pageTitles[page]}</h1>
      <button onClick={onRefresh} disabled={refreshing} className="a-btn a-btn-line btn-icon" aria-label="Actualiser" title="Actualiser"><RefreshCw size={17} className={refreshing ? "animate-spin" : ""} /></button>
      <button onClick={() => setLang(other.code)} className="a-btn a-btn-line to-lang" lang={other.code} aria-label={other.name} translate="no"><LangFlag code={other.code} /><span translate="no">{other.name}</span></button>
      <a href="/" target="_blank" rel="noopener" className="a-btn a-btn-line to-site" aria-label="Voir le site"><ExternalLink size={17} /><span>Voir le site</span></a>
    </header>
  );
}
