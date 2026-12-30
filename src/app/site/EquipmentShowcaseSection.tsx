import { sized } from "../../lib/photo";
import { useEffect, useState } from "react";
import { api } from "../../lib/api";
import { published } from "../../lib/snapshot";
import { addToDay, bookDay, declare } from "../../lib/day";
import { Modal, Pagination, scrollToSection, useLang } from "./shared";
import { Tale } from "./Tale";

const stock = (n: number) => (n > 0 ? `${n} disponible${n > 1 ? "s" : ""}` : "Indisponible");

export default function EquipmentShowcaseSection({ onLoaded }: { onLoaded: (count: number) => void }) {
  const { t } = useLang();
  const [equipments, setEquipments] = useState<any[]>(published("materiels") ?? []);
  const [selectedEq, setSelectedEq] = useState<any | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const fetchPublicMateriels = async () => {
      try {
        const { data, error } = await api.from('materiels').select('id,name,category,image,description,total_qty,available_qty,rental_price_per_day,condition,location');
        if (!error && data) { declare("gear", data.map((e) => e.name || "")); setEquipments(data); onLoaded(data.length); }
      } catch (e) {
        console.error(e);
      }
    };
    fetchPublicMateriels();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [equipments]);

  const toImg = (img: any) => {
    if (!img || typeof img !== 'string') return null;
    if (img.startsWith('http')) return img;
    return `https://images.unsplash.com/${img}?auto=format&fit=crop&w=900&q=80`;
  };

  const displayList = equipments.map((eq: any) => ({
        name: eq.name || 'Équipement sans nom',
        category: eq.category || 'Général',
        location: eq.location || '',
        status: eq.condition || 'Bon',
        desc: eq.description || '',
        image: toImg(eq.image),
        totalQty: eq.total_qty || 0,
        availableQty: eq.available_qty || 0,
        price: eq.rental_price_per_day || 0,
      }));

  const itemsPerPage = 10;
  const totalPages = Math.ceil(displayList.length / itemsPerPage);
  const paginatedEq = displayList.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  const handlePageChange = (pageNum: number) => {
    setPage(pageNum);
    scrollToSection("equipements");
  };

  if (equipments.length === 0) return null;

  return (
    <section id="equipements" className="sec bg-white">
      <div className="wrap">
        <div className="sec-head">
          <Tale hour={0.38}>On s'équipe. Tout est prêt, il ne manque que vous.</Tale>
          <h2>{t("Matériel à louer")}</h2>
          <p className="lead">{t("Location à la journée, selon le stock disponible.")}</p>
        </div>

        <div className="gear">
          {paginatedEq.map((eq, i) => (
            <button type="button" key={`${eq.name}-${i}`} onClick={() => setSelectedEq(eq)}>
              {eq.image ? <img src={sized(eq.image, 640)} alt="" loading="lazy" className="gear-img" /> : <span className="gear-img" />}
              <div>
                <h3>{t(eq.name)}</h3>
                <p className="soft">{t(eq.category)}</p>
              </div>
              <div className="price">
                {t(eq.price ? `${eq.price} TND/jour` : "Inclus")}
                <span>{t(stock(eq.availableQty))}</span>
              </div>
            </button>
          ))}
        </div>
        <Pagination page={page} total={totalPages} onChange={handlePageChange} />
      </div>

      {selectedEq && (
        <Modal wide={Boolean(selectedEq.image)} label={t(selectedEq.name)} onClose={() => setSelectedEq(null)}>
          {selectedEq.image && <img src={sized(selectedEq.image, 1200)} alt="" className="modal-photo" />}
          <div className="modal-text" style={selectedEq.image ? undefined : { padding: 0 }}>
            <h2>{t(selectedEq.name)}</h2>
            {selectedEq.desc && <p className="soft">{t(selectedEq.desc)}</p>}
            <dl className="specs" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <div><dt>{t("Location")}</dt><dd>{t(selectedEq.price ? `${selectedEq.price} TND/jour` : "Inclus")}</dd></div>
              <div><dt>{t("Stock")}</dt><dd>{t(`${selectedEq.availableQty} sur ${selectedEq.totalQty}`)}</dd></div>
              <div><dt>{t("État")}</dt><dd>{t(selectedEq.status)}</dd></div>
              {selectedEq.location && <div><dt>{t("Emplacement")}</dt><dd>{t(selectedEq.location)}</dd></div>}
            </dl>
            <button type="button" className="btn btn-amber btn-full" onClick={() => { addToDay(selectedEq.name); setSelectedEq(null); bookDay(); }}>
              {t("Réserver cet équipement")}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
