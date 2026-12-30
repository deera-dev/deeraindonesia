import { Modal } from "@deera/shared/components/aurum";
import { money } from "../../../../shared/components/charts/format";
import type { CustomerListItem } from "../../schema";
import { fmtNumber } from "../../utils";
import SheetFacts from "../shared/SheetFacts";

/** What one customer bought in the period on screen, from the ranking under the lists. */
export default function CustomerDetail({
  name,
  customer: c,
  onClose,
}: {
  name: string | null;
  customer?: CustomerListItem;
  onClose: () => void;
}) {
  const profit = Number(c?.profit) || 0;
  const times = Number(c?.jumlahTransaksi) || 0;
  return (
    <Modal open={name !== null} dock closeOnBack title={name ?? ""} onClose={onClose}>
      {c ? (
        <SheetFacts
          facts={[
            { label: "Belanja", value: money(Number(c.revenue) || 0) },
            { label: profit < 0 ? "Rugi" : "Untung", value: money(Math.abs(profit)) },
            { label: "Jumlah", value: `${fmtNumber(c.qty)} pcs` },
            {
              label: "Transaksi",
              value: `${fmtNumber(times)} kali`,
              sub: times > 0 ? `rata-rata ${money((Number(c.revenue) || 0) / times)}` : null,
            },
          ]}
        />
      ) : (
        <p className="text-sm text-aurum-text-muted">
          Belanjanya belum masuk 50 besar di rentang tanggal ini, jadi rinciannya nggak ada di
          laporan ini.
        </p>
      )}
    </Modal>
  );
}
