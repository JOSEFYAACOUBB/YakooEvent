import { toast as show } from "sonner";
import { tr } from "./index";

/** Notifications dans la langue de l'administration. */
export const toast = {
  success: (text: string) => show.success(tr(text)),
  error: (text: string) => show.error(tr(text)),
  info: (text: string) => show.info(tr(text)),
  warning: (text: string) => show.warning(tr(text)),
};
