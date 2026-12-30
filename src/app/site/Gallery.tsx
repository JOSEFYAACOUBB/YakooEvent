import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { sized } from "../../lib/photo";
import { api } from "../../lib/api";
import { published } from "../../lib/snapshot";
import { Reveal } from "./scenery";
import { Modal, calm, useLang } from "./shared";

export type Photo = { id: number; image: string; caption: string; category: string; outing?: string; outing_date?: string | null };
const LOCALE = { fr: "fr-FR", en: "en-GB", ar: "ar-TN-u-nu-latn" };

// Plusieurs parties de la page montrent ces photos : une seule demande suffit
let request: Promise<Photo[]> | undefined;
const loadGallery = () => (request ??= Promise.resolve(
  api.from("gallery").select("*").order("display_order").order("id", { ascending: false }).then(({ data }) => (data ?? []) as Photo[]),
));

export function useGallery(category?: string) {
  const [photos, setPhotos] = useState<Photo[]>(() => ((published("gallery") ?? []) as Photo[]).filter((p) => !category || p.category === category));
  useEffect(() => { loadGallery().then((all) => setPhotos(all.filter((p) => !category || p.category === category))); }, [category]);
  return photos;
}

/**
 * En attendant la première photo de la galerie : les photos d'activités prises pendant de vraies sorties.
 * Les autres photos d'activités montrent du matériel, elles n'ont pas leur place ici.
 */
const TAKEN_OUTSIDE = [
  "de86bc73-9e91-45a3-af43-a32c47472ca2", // jeu d'équilibre, avec les scouts
  "fc2e6f19-63a1-4a29-b566-92462240bce2", // le pêcheur, avec les scouts
  "f750fca4-179f-488e-92f6-1d38a121e815", // domino géant
  "173950ca-bb17-43aa-b8dd-835d0b56d6f7", // dama géant
  "8668fdf5-f691-4a7c-a3d7-25d09d650ee2", // tapis twister
];
let past: Promise<Photo[]> | undefined;
const loadPast = () => (past ??= loadGallery().then(async (photos) => {
  const shown = outings(photos);
  if (shown.length) return shown;
  const { data } = await api.from("activities").select("id,title,image_url").in("id", TAKEN_OUTSIDE);
  return spare(data);
}));
// Les photos de repas ont leur propre section, sauf dans l'album d'une rencontre
const outings = (photos: Photo[]) => photos.filter((p) => p.category !== "Repas" || p.outing);
function spare(data?: any[] | null): Photo[] {
  return TAKEN_OUTSIDE.flatMap((id, i) => {
    const found = data?.find((a: any) => a.id === id && a.image_url);
    return found ? [{ id: -1 - i, image: found.image_url, caption: calm(found.title), category: "" }] : [];
  });
}
const publishedPast = (): Photo[] => {
  const shown = outings((published("gallery") ?? []) as Photo[]);
  return shown.length ? shown : spare(published("activities"));
};
export function usePastPhotos() {
  const [photos, setPhotos] = useState<Photo[]>(publishedPast);
  useEffect(() => { loadPast().then(setPhotos); }, []);
  return photos;
}

/** Photo en grand, avec passage d'une photo à l'autre. */
function Viewer({ photos, start, title, onClose }: { photos: Photo[]; start: number; title?: string; onClose: () => void }) {
  const { lang, t } = useLang();
  const [i, setI] = useState(start);
  const count = photos.length;
  const go = (by: number) => setI((n) => (n + by + count) % count);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const forward = lang === "ar" ? "ArrowLeft" : "ArrowRight", back = lang === "ar" ? "ArrowRight" : "ArrowLeft";
      if (e.key === forward) go(1);
      if (e.key === back) go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lang, count]);

  const shown = photos[i];
  const text = shown.caption ? t(shown.caption) : title ?? "";
  return (
    <Modal photo label={text || t("Photo")} onClose={onClose}>
      <img key={shown.id} src={sized(shown.image, 1600)} alt={text} />
      <div className="photo-bar">
        {count > 1 && <button type="button" onClick={() => go(-1)} aria-label={t("Photo précédente")}><ChevronLeft size={26} /></button>}
        <p>{text}{title && count > 1 && <> <bdi dir="ltr">{i + 1}/{count}</bdi></>}</p>
        {count > 1 && <button type="button" onClick={() => go(1)} aria-label={t("Photo suivante")}><ChevronRight size={26} /></button>}
      </div>
    </Modal>
  );
}

export function PhotoGrid({ photos }: { photos: Photo[] }) {
  const { t } = useLang();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <div className="photos">
        {photos.map((p, i) => (
          <Reveal key={p.id} kind="cut" delay={(i % 3) * 90}>
            <button type="button" className="photo" onClick={() => setOpen(i)} aria-label={p.caption ? t(p.caption) : `${t("Agrandir la photo")} ${i + 1}`}>
              <img src={sized(p.image, 900)} alt="" loading="lazy" decoding="async" />
              {p.caption && <span>{t(p.caption)}</span>}
            </button>
          </Reveal>
        ))}
      </div>
      {open !== null && <Viewer photos={photos} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/** Une rencontre : quelques photos, son nom, sa date ; un clic ouvre toutes ses photos. */
function Outing({ photos }: { photos: Photo[] }) {
  const { lang, t } = useLang();
  const [open, setOpen] = useState(false);
  const { outing = "", outing_date, category } = photos[0];
  const title = t(outing);
  const date = outing_date && new Date(`${outing_date}T12:00:00`).toLocaleDateString(LOCALE[lang], { day: "numeric", month: "long", year: "numeric" });
  const count = photos.length > 1 ? t(`${photos.length} photos`) : t("1 photo");
  return (
    <>
      <button type="button" className="outing" onClick={() => setOpen(true)}>
        <div className="outing-pics">{photos.slice(0, 5).map((p, i) => <img key={p.id} src={sized(p.image, i ? 500 : 900)} alt="" loading="lazy" decoding="async" />)}</div>
        <h3>{title}</h3>
        <p>{[date, category && t(category), count].filter(Boolean).join(" · ")}</p>
      </button>
      {open && <Viewer photos={photos} start={0} title={title} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Regroupe les photos par rencontre, la plus récente d'abord. */
export function byOuting(photos: Photo[]) {
  const groups = new Map<string, Photo[]>();
  for (const p of photos) if (p.outing) {
    const key = `${p.outing}|${p.outing_date ?? ""}`;
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  return [...groups.entries()].sort(([, a], [, b]) => (b[0].outing_date ?? "").localeCompare(a[0].outing_date ?? ""));
}

const STEP = 6;
/** Photos des vraies sorties, gérées dans l'admin. La section n'apparaît qu'avec au moins une photo. */
export default function Gallery() {
  const { t } = useLang();
  const all = usePastPhotos();
  const [active, setActive] = useState("");
  const [limit, setLimit] = useState(STEP);
  if (!all.length) return null;
  const categories = [...new Set(all.map((p) => p.category).filter(Boolean))];
  const chosen = active ? all.filter((p) => p.category === active) : all;
  const outings = byOuting(chosen), photos = chosen.filter((p) => !p.outing);
  return (
    <section id="photos" className="sec bg-white">
      <div className="wrap">
        <div className="sec-head">
          <h2>{t("Nos événements passés")}</h2>
          <p className="lead">{t("Eux, ils y étaient. De vrais groupes, de vraies journées chez Yakoo.")}</p>
        </div>
        {categories.length > 1 && (
          <div className="tabs">
            {["", ...categories].map((c) => <button type="button" key={c} aria-pressed={active === c} onClick={() => { setActive(c); setLimit(STEP); }}>{t(c || "Tous")}</button>)}
          </div>
        )}
        {outings.length > 0 && <div className="outings">{outings.slice(0, limit).map(([key, list]) => <Reveal key={key}><Outing photos={list} /></Reveal>)}</div>}
        {photos.length > 0 && <PhotoGrid key={active} photos={photos.slice(0, limit)} />}
        {Math.max(photos.length, outings.length) > limit && <div className="more"><button type="button" className="btn btn-line" onClick={() => setLimit(limit + STEP)}>{t("Voir plus de photos")}</button></div>}
      </div>
    </section>
  );
}
