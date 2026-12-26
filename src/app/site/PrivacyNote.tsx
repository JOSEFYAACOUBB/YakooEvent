import { LEGAL } from "../../lib/legal-paths";
import { useLang } from "./shared";

/** Sous chaque formulaire : à quoi servent les informations envoyées. */
export function PrivacyNote() {
  const { t } = useLang();
  return <p className="note">{t("Vos informations servent seulement à traiter votre demande.")} <a href={LEGAL.privacy.path} target="_blank" rel="noopener">{t("Confidentialité")}</a></p>;
}
