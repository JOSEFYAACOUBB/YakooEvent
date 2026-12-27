import type { SiteLang } from "../../lib/i18n";

/** Drapeau devant chaque langue. Dessiné ici : Windows n'affiche pas les drapeaux emoji. */
export function LangFlag({ code }: { code: SiteLang }) {
  return (
    <svg className="lang-flag" viewBox="0 0 30 20" aria-hidden="true">
      {code === "fr" && <><path fill="#fff" d="M0 0h30v20H0z" /><path fill="#0055A4" d="M0 0h10v20H0z" /><path fill="#EF4135" d="M20 0h10v20H20z" /></>}
      {code === "en" && (
        <>
          <path fill="#012169" d="M0 0h30v20H0z" />
          <path stroke="#fff" strokeWidth="4" d="m0 0 30 20M30 0 0 20" />
          <path stroke="#C8102E" strokeWidth="1.6" d="m0 0 30 20M30 0 0 20" />
          <path stroke="#fff" strokeWidth="6.6" d="M15 0v20M0 10h30" />
          <path stroke="#C8102E" strokeWidth="4" d="M15 0v20M0 10h30" />
        </>
      )}
      {code === "ar" && (
        <>
          <path fill="#C8102E" d="M0 0h30v20H0z" />
          <circle cx="15" cy="10" r="6.4" fill="#fff" />
          <circle cx="15" cy="10" r="4.7" fill="#C8102E" />
          <circle cx="16.3" cy="10" r="3.8" fill="#fff" />
          <path fill="#C8102E" d="m13.4 10 2.2-.75.02-2.33 1.38 1.87 2.22-.7L17.87 10l1.35 1.91-2.22-.7-1.38 1.87-.02-2.33z" />
        </>
      )}
    </svg>
  );
}
