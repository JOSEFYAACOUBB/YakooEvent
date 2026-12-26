import { useState } from "react";
import { X } from "lucide-react";
import { setMotion, shouldAskMotion, useMotion } from "../../lib/scroll";
import { useLang } from "./shared";

/** Proposé quand l'appareil a coupé les animations (réglage courant sous Windows). */
export function MotionBar() {
  const { t } = useLang();
  const [open, setOpen] = useState(shouldAskMotion);
  if (!open) return null;
  const choose = (on: boolean) => { setMotion(on); setOpen(false); };
  return (
    <div className="motion-bar" role="region" aria-label={t("Animations")}>
      <div className="wrap">
      <p>{t("Votre appareil a coupé les animations.")}</p>
      <button type="button" className="btn btn-amber" onClick={() => choose(true)}>{t("Activer les animations")}</button>
      <button type="button" className="motion-x" aria-label={t("Fermer")} onClick={() => choose(false)}><X size={22} /></button>
      </div>
    </div>
  );
}

/** Pour changer d'avis à tout moment, en bas de page. */
export function MotionToggle() {
  const { t } = useLang();
  const on = useMotion();
  return <button type="button" onClick={() => setMotion(!on)}>{t(on ? "Arrêter les animations" : "Activer les animations")}</button>;
}
