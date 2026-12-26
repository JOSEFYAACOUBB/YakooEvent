export type LegalPage = "mentions" | "privacy" | "terms";
export const LEGAL: Record<LegalPage, { path: string; title: string }> = {
  mentions: { path: "/mentions-legales", title: "Mentions légales" },
  privacy: { path: "/confidentialite", title: "Confidentialité" },
  terms: { path: "/cgv", title: "CGV" },
};
