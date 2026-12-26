import { useContext, useEffect, useState } from "react";
import { supabase } from "../../supabaseClient";
import { ContentContext, useLang } from "./shared";

/**
 * Limite de personnes par jour (admin > Options de réservation).
 * `problem(date, personnes)` renvoie le texte à afficher si le groupe ne tient pas ce jour-là.
 * La base refait ce contrôle à l'envoi.
 */
export function useDays() {
  const { t } = useLang();
  const limit = Number(useContext(ContentContext)["max_people_per_day"]) || 0;
  const [left, setLeft] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!limit) return;
    supabase.rpc("days_left").then(({ data }) => {
      if (Array.isArray(data)) setLeft(Object.fromEntries(data.map((d: { day: string; places: number }) => [d.day, d.places])));
    });
  }, [limit]);
  return (date: string, people: number): string | null => {
    if (!limit || !date || people < 1) return null;
    const places = left[date] ?? limit;
    if (people <= places) return null;
    return places === 0
      ? t("Cette date est complète. Choisissez un autre jour.")
      : t(`Places restantes ce jour-là : ${places}. Choisissez un autre jour, réduisez le groupe ou appelez-nous.`);
  };
}
