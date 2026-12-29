import { useMemo } from "react";
import PdfModal from "../../../shared/components/PdfModal";
import type { KirimGroup } from "../schema";
import { buildSuratJalanCmtName, buildSuratJalanCmtSpec, groupRowsByKode } from "../utils";

export default function SuratJalanCmtModal({
  group,
  onClose,
}: {
  group: KirimGroup;
  onClose: () => void;
}) {
  const spec = useMemo(() => buildSuratJalanCmtSpec(group), [group]);
  return (
    <PdfModal
      title="Surat Jalan CMT"
      subtitle={group.kirimNo}
      spec={spec}
      docName={buildSuratJalanCmtName(group.namaVendor, groupRowsByKode(group.rows))}
      fallbackName="surat-jalan-cmt"
      shareText={`Surat Jalan CMT\n${group.kirimNo}\nVendor: ${group.namaVendor}\nTotal: ${spec.totalQty} pcs`}
      failMessage="PDF surat jalan tidak bisa dibuat. Coba lagi."
      onClose={onClose}
    />
  );
}
