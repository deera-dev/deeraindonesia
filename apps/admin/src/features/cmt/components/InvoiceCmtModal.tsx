import { useMemo } from "react";
import type { CmtKasbonRow, KirimGroup } from "../schema";
import {
  buildInvoiceCmt,
  buildInvoiceCmtName,
  buildInvoiceCmtSpec,
  fmtRp,
  groupRowsByKode,
} from "../utils";
import PdfModal from "./PdfModal";

export default function InvoiceCmtModal({
  group,
  kasbonRows = [],
  dibayar = false,
  onClose,
}: {
  group: KirimGroup;
  kasbonRows?: CmtKasbonRow[];
  dibayar?: boolean;
  onClose: () => void;
}) {
  const inv = useMemo(
    () => buildInvoiceCmt(group, kasbonRows, { dibayar }),
    [group, kasbonRows, dibayar],
  );
  const spec = useMemo(() => buildInvoiceCmtSpec(group, inv), [group, inv]);
  const docName = buildInvoiceCmtName(group.namaVendor, groupRowsByKode(inv.lines));

  return (
    <PdfModal
      title="Invoice CMT"
      kirimNo={group.kirimNo}
      spec={spec}
      docName={docName}
      fallbackName="invoice-cmt"
      shareText={`Invoice CMT\n${spec.no}\nVendor: ${group.namaVendor}\nTotal ditransfer: ${fmtRp(inv.totalTransfer)}`}
      shareTitle={docName}
      failMessage="PDF invoice tidak bisa dibuat. Coba lagi."
      onClose={onClose}
    />
  );
}
