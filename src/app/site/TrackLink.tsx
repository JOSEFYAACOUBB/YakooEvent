import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { readBooking, saveTrack, trackPath } from "../../lib/tracking";
import { useLang } from "./shared";

/** Bouton « Suivre ma réservation », affiché seulement si le lien répond vraiment. */
export default function TrackLink({ track }: { track: string }) {
  const { lang, t } = useLang();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let on = true;
    readBooking(track).then((b) => { if (b && on) { saveTrack(track); setReady(true); } }, () => {});
    return () => { on = false; };
  }, [track]);
  return ready ? <a className="btn btn-navy" href={trackPath(track, lang)}><MapPin size={20} />{t("Suivre ma réservation")}</a> : null;
}
