import { Button, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import type { Shipment } from "../hooks";
import { daysLate, fmtRp, fmtTanggal, groupRowsByKode } from "../utils";

function Note({ shipment, late }: { shipment: Shipment; late: number | null }) {
  const { group, money, tab } = shipment;
  if (tab === "vendor") {
    if (late === null) {
      return (
        <RowMeta>
          {group.estimasiSelesai
            ? `Balik ${fmtTanggal(group.estimasiSelesai)}`
            : `Dikirim ${fmtTanggal(group.tanggalKirim)}`}
        </RowMeta>
      );
    }
    return <RowMeta tone="warning">{late === 0 ? "Balik hari ini" : `Telat ${late} hari`}</RowMeta>;
  }
  if (group.status === "batal") return <RowMeta>Dibatalkan</RowMeta>;
  if (tab === "selesai") return <RowMeta tone="success">Udah dibayar</RowMeta>;
  if (!group.hargaUpah) return <RowMeta tone="warning">Upah belum diisi</RowMeta>;
  return (
    <RowMeta tone="strong">
      Belum dibayar, {fmtRp(money.totalBersih)}
      {group.gajiCmtId ? ", ada di gajian" : ""}
    </RowMeta>
  );
}

/** One shipment: who has it, what is in it, and the one thing to do next. */
export default function ShipmentRow({
  shipment,
  photoOf,
  onOpen,
  onReceive,
  onPaid,
}: {
  shipment: Shipment;
  photoOf: (kode: string) => string | null | undefined;
  onOpen: (shipment: Shipment) => void;
  onReceive: (shipment: Shipment) => void;
  onPaid: (shipment: Shipment) => void;
}) {
  const { group, tab } = shipment;
  const kodes = groupRowsByKode(group.rows);
  const pcs = group.rows.reduce(
    (n, r) => n + (Number(tab === "vendor" ? r.qty : (r.qty_setor ?? r.qty)) || 0),
    0,
  );
  const late = daysLate(group.estimasiSelesai, localDateStr());

  return (
    <div data-record={group.kirimNo}>
      <PhotoRow
        photo={photoOf(kodes[0]?.kode ?? "")}
        badge={kodes.length > 1 && `+${kodes.length - 1}`}
        title={group.namaVendor}
        onOpen={() => onOpen(shipment)}
        openLabel={`Buka kiriman ${group.namaVendor}, ${group.kirimNo}`}
        action={
          tab === "vendor" ? (
            <Button
              size="sm"
              variant={late === null ? "outline" : "primary"}
              onClick={() => onReceive(shipment)}
            >
              Terima
            </Button>
          ) : tab === "bayar" ? (
            group.hargaUpah ? (
              <Button size="sm" variant="outline" onClick={() => onPaid(shipment)}>
                Dibayar
              </Button>
            ) : (
              <Button size="sm" onClick={() => onOpen(shipment)}>
                Isi upah
              </Button>
            )
          ) : undefined
        }
      >
        <RowMeta tone="strong">{kodes.map((k) => k.kode).join(", ")}</RowMeta>
        <RowMeta>{pcs} pcs</RowMeta>
        <Note shipment={shipment} late={late} />
        <span className="font-body text-sm font-bold text-aurum-accent underline underline-offset-2">
          Lihat isi
        </span>
      </PhotoRow>
    </div>
  );
}
