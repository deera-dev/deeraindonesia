import { useMemo } from "react";
import PdfModal from "../../../shared/components/PdfModal";
import type { BahanItemRow } from "../schema";
import { buildSuratJalanPinjamSpec } from "../utils";

export default function SuratJalanPinjamModal({
  items,
  onClose,
}: {
  items: BahanItemRow[];
  onClose: () => void;
}) {
  const spec = useMemo(() => buildSuratJalanPinjamSpec(items), [items]);
  return (
    <PdfModal
      title="Surat Jalan Pinjam Bahan"
      subtitle={spec.no}
      spec={spec}
      docName={`Surat Jalan ${spec.no} - Deera Indonesia`}
      fileName={spec.fileName}
      shareText={`Surat Jalan Pinjam Bahan\n${spec.no}`}
      failMessage="PDF surat jalan tidak bisa dibuat. Coba lagi."
      onClose={onClose}
    />
  );
}
