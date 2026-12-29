/** @jsxImportSource ./i18n */
import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { tr } from "./i18n";
import { SECTIONS, TASKS } from "./nav";
import { type Page, type Reservation, StatusBadge, pageTitles } from "./shared";

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا");
type Hit = { key: string; label: string; detail?: string; own?: boolean; status?: Reservation["status"]; go: () => void };

/** Recherche : une action, une page ou un client. S'ouvre avec le bouton du haut ou Ctrl + K. */
export default function Finder({ reservations, onNavigate, onOpen }: { reservations: Reservation[]; onNavigate: (p: Page, part?: string) => void; onOpen: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(true); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const close = () => { setOpen(false); setQ(""); setAt(0); };

  const words = plain(q).split(/\s+/).filter(Boolean), digits = q.replace(/\D/g, "");
  const has = (text: string) => words.every(w => text.includes(w));
  const pages = SECTIONS.flatMap(s => s.pages);
  const hits: Hit[] = [
    ...TASKS.filter(t => has(plain(`${t.label} ${t.words} ${tr(t.label)} ${pageTitles[t.page]}`))).map(t => ({ key: t.label, label: t.label, detail: pageTitles[t.page], go: () => onNavigate(t.page, t.part) })),
    ...(words.length ? pages.filter(p => has(plain(`${pageTitles[p]} ${tr(pageTitles[p])}`))).map(p => ({ key: "page-" + p, label: pageTitles[p], detail: "Page", go: () => onNavigate(p) })) : []),
    ...(q.trim().length > 1 ? reservations.filter(r => has(plain(`${r.client} ${r.email}`)) || (digits.length > 3 && r.phone.replace(/\D/g, "").includes(digits))).slice(0, 6)
      .map(r => ({ key: r.id, label: r.client, detail: r.date, own: true, status: r.status, go: () => onOpen(r.id) })) : []),
  ].slice(0, words.length ? 14 : 25);
  const active = Math.min(at, hits.length - 1);
  const choose = (h?: Hit) => { if (h) { close(); h.go(); } };
  const move = (n: number) => { const next = (active + n + hits.length) % hits.length; setAt(next); list.current?.children[next]?.scrollIntoView({ block: "nearest" }); };

  return (
    <>
      <button className="a-btn a-btn-line to-find" aria-label="Rechercher" onClick={() => setOpen(true)}><Search size={17} /><span>Rechercher</span></button>
      {open && (
        <div className="finder" role="dialog" aria-modal="true" aria-label="Rechercher">
          <div className="sheet-back" data-close onClick={close} />
          <div className="finder-in">
            <input autoFocus type="search" value={q} placeholder="Que voulez-vous faire ? Un prix, une photo, un client..." aria-label="Rechercher" aria-controls="finder-list" aria-activedescendant={hits[active] ? `finder-${active}` : undefined}
              onChange={e => { setQ(e.target.value); setAt(0); }}
              onKeyDown={e => { if (!hits.length) return; if (e.key === "ArrowDown") { e.preventDefault(); move(1); } if (e.key === "ArrowUp") { e.preventDefault(); move(-1); } if (e.key === "Enter") choose(hits[active]); }} />
            <ul id="finder-list" role="listbox" aria-label="Résultats" ref={list}>
              {hits.map((h, i) => (
                <li key={h.key} id={`finder-${i}`} role="option" aria-selected={i === active} onClick={() => choose(h)} onMouseMove={() => { if (i !== at) setAt(i); }}>
                  <b translate={h.own ? "no" : undefined}>{h.label}</b><span className="muted">{h.detail}</span>{h.status && <StatusBadge status={h.status} />}
                </li>
              ))}
            </ul>
            {!hits.length && <p className="empty">Rien trouvé. Essayez un mot plus simple, comme « prix » ou « photo ».</p>}
          </div>
        </div>
      )}
    </>
  );
}
