/** @jsxImportSource ./i18n */
import { useState } from "react";
import { FileDown, FileSpreadsheet } from "lucide-react";
import { toast } from "./i18n/toast";
import { type PdfDoc, downloadListPdf } from "./listPdf";

/** Télécharger ce qui est affiché : PDF à imprimer ou à envoyer, Excel pour calculer. */
export function ExportButtons({ pdf, excel, disabled = false }: { pdf: () => PdfDoc; excel: () => void; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const make = async () => {
    setBusy(true);
    try { await downloadListPdf(pdf()); } catch { toast.error("Le PDF n'a pas pu être créé. Réessayez."); }
    setBusy(false);
  };
  return (
    <>
      <button type="button" className="a-btn a-btn-line" disabled={disabled || busy} onClick={make} title="Télécharger en PDF"><FileDown size={16} /> PDF</button>
      <button type="button" className="a-btn a-btn-line" disabled={disabled} onClick={excel} title="Télécharger pour Excel"><FileSpreadsheet size={16} /> Excel</button>
    </>
  );
}
