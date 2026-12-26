import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { sized } from "../../lib/photo";
import { supabase } from "../../supabaseClient";
import { Reveal } from "./scenery";
import { Modal, useLang } from "./shared";

export type Photo = { id: number; image: string; caption: string; category: string };

export function useGallery(category?: string) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  useEffect(() => {
    supabase.from("gallery").select("id, image, caption, category").order("display_order").order("id", { ascending: false })
      .then(({ data }) => setPhotos(((data ?? []) as Photo[]).filter((p) => !category || p.category === category)));
  }, [category]);
  return photos;
}

export function PhotoGrid({ photos }: { photos: Photo[] }) {
  const { lang, t } = useLang();
  const [open, setOpen] = useState<number | null>(null);
  const go = (by: number) => setOpen((i) => (i === null ? null : (i + by + photos.length) % photos.length));
  const count = photos.length;

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      const forward = lang === "ar" ? "ArrowLeft" : "ArrowRight", back = lang === "ar" ? "ArrowRight" : "ArrowLeft";
      if (e.key === forward) go(1);
      if (e.key === back) go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open === null, lang, count]);

  const shown = open === null ? null : photos[open];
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
      {shown && (
        <Modal photo label={shown.caption ? t(shown.caption) : t("Photo")} onClose={() => setOpen(null)}>
          <img key={shown.id} src={sized(shown.image, 1600)} alt={t(shown.caption)} />
          <div className="photo-bar">
            {count > 1 && <button type="button" onClick={() => go(-1)} aria-label={t("Photo précédente")}><ChevronLeft size={26} /></button>}
            <p>{t(shown.caption)}</p>
            {count > 1 && <button type="button" onClick={() => go(1)} aria-label={t("Photo suivante")}><ChevronRight size={26} /></button>}
          </div>
        </Modal>
      )}
    </>
  );
}

const STEP = 6;
/** Photos des vraies sorties, gérées dans l'admin. La section n'apparaît qu'avec au moins une photo. */
export default function Gallery() {
  const { t } = useLang();
  const all = useGallery();
  const [active, setActive] = useState("");
  const [limit, setLimit] = useState(STEP);
  if (!all.length) return null;
  const categories = [...new Set(all.map((p) => p.category).filter(Boolean))];
  const photos = active ? all.filter((p) => p.category === active) : all;
  return (
    <section id="photos" className="sec bg-white">
      <div className="wrap">
        <div className="sec-head">
          <h2>{t("Nos sorties en photos")}</h2>
          <p className="lead">{t("Eux, ils y étaient. De vrais groupes, de vraies journées chez Yakoo.")}</p>
        </div>
        {categories.length > 1 && (
          <div className="tabs">
            {["", ...categories].map((c) => <button type="button" key={c} aria-pressed={active === c} onClick={() => { setActive(c); setLimit(STEP); }}>{t(c || "Tous")}</button>)}
          </div>
        )}
        <PhotoGrid key={active} photos={photos.slice(0, limit)} />
        {photos.length > limit && <div className="more"><button type="button" className="btn btn-line" onClick={() => setLimit(limit + STEP)}>{t("Voir plus de photos")}</button></div>}
      </div>
    </section>
  );
}
