import type { ComponentType } from "react";
import { LEGAL } from "./lib/legal-paths";

type Loaded = Promise<ComponentType>;
/** Pages du site public. Chacune n'est téléchargée que si on l'ouvre. */
export const PAGES: Record<string, () => Loaded> = {
  "/": () => import("./app/App").then((m) => m.default),
  "/entreprises": () => import("./app/site/GroupPage").then(({ default: P }) => () => <P kind="company" />),
  "/ecoles": () => import("./app/site/GroupPage").then(({ default: P }) => () => <P kind="school" />),
  "/preparer": () => import("./app/site/PreparePage").then((m) => m.default),
  "/repas": () => import("./app/site/MealsPage").then((m) => m.default),
  "/suivi": () => import("./app/site/TrackPage").then((m) => m.default),
  [LEGAL.mentions.path]: () => import("./app/site/LegalPage").then(({ default: P }) => () => <P id="mentions" />),
  [LEGAL.privacy.path]: () => import("./app/site/LegalPage").then(({ default: P }) => () => <P id="privacy" />),
  [LEGAL.terms.path]: () => import("./app/site/LegalPage").then(({ default: P }) => () => <P id="terms" />),
};
