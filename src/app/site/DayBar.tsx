import { useEffect, useState } from "react";
import { ChevronUp, X } from "lucide-react";
import { bookDay, clearDay, removeFromDay, useDay } from "../../lib/day";
import { useLang } from "./shared";

/** Barre qui suit le visiteur dès son premier choix. Elle s'efface devant le formulaire. */
export default function DayBar() {
  const { t } = useLang();
  const items = useDay();
  const [open, setOpen] = useState(false);
  const [atForm, setAtForm] = useState(false);
  const shown = items.length > 0 && !atForm;

  useEffect(() => {
    const form = document.getElementById("reservation");
    if (!form) return;
    const watch = new IntersectionObserver(([e]) => setAtForm(e.isIntersecting), { rootMargin: "-25% 0px -25% 0px" });
    watch.observe(form);
    return () => watch.disconnect();
  }, []);
  // Laisse la place au bouton WhatsApp sur téléphone
  useEffect(() => {
    document.documentElement.classList.toggle("has-day", shown);
    return () => document.documentElement.classList.remove("has-day");
  }, [shown]);
  useEffect(() => { if (!shown) setOpen(false); }, [shown]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <p className="sr-only" role="status">{items.length > 0 ? `${t("Ma journée")} : ${t(`${items.length} choix`)}` : ""}</p>
      {shown && (
        <div className="day-bar" role="region" aria-label={t("Ma journée")}>
          {open && (
            <div className="day-list" id="day-list">
              <ul>
                {items.map((x) => (
                  <li key={x}><span>{t(x)}</span><button type="button" onClick={() => removeFromDay(x)} aria-label={`${t("Retirer")} : ${t(x)}`}><X size={20} /></button></li>
                ))}
              </ul>
              <button type="button" className="day-clear" onClick={clearDay}>{t("Tout effacer")}</button>
            </div>
          )}
          <div className="day-in">
            <button type="button" className="day-count" aria-expanded={open} aria-controls="day-list" onClick={() => setOpen(!open)}>
              <span><strong>{t("Ma journée")}</strong><small key={items.length}>{t(`${items.length} choix`)}</small></span>
              <ChevronUp size={22} style={open ? { rotate: "180deg" } : undefined} />
            </button>
            <button type="button" className="btn btn-amber" onClick={bookDay}>{t("Réserver")}</button>
          </div>
        </div>
      )}
    </>
  );
}
