import { DataTable, GroupLabel } from "@deera/shared/components/aurum";
import type { StokBahanRow } from "../schema";
import { fmtJumlah } from "../utils";
import { stokTone } from "./StokPanel";

const nowrap = "whitespace-nowrap";

function Table({ caption, rows }: { caption: string; rows: StokBahanRow[] }) {
  return (
    <DataTable
      caption={caption}
      rows={rows}
      rowKey={(r) => `${r.nama_bahan}-${r.satuan}`}
      columns={[
        {
          key: "bahan",
          label: "Bahan",
          grow: true,
          cell: (r) => <span className="font-extrabold">{r.nama_bahan}</span>,
        },
        { key: "masuk", label: "Masuk", align: "right", cell: (r) => fmtJumlah(r.total_masuk) },
        {
          key: "kepakai",
          label: "Kepakai",
          align: "right",
          cell: (r) => fmtJumlah(r.total_keluar),
        },
        {
          key: "sisa",
          label: "Sisa",
          align: "right",
          cell: (r) => (
            <span className={`font-extrabold ${nowrap} ${stokTone(Number(r.stok_sisa))}`}>
              {fmtJumlah(r.stok_sisa)} {r.satuan}
            </span>
          ),
        },
      ]}
    />
  );
}

/** Fabric stock on a laptop: two tables side by side, so a name stays close to its numbers. */
export default function StokTable({
  minus,
  rest,
}: {
  minus: StokBahanRow[];
  rest: StokBahanRow[];
}) {
  const half = Math.ceil(rest.length / 2);
  return (
    <div className="xl:grid xl:grid-cols-2 xl:gap-x-4 xl:items-start">
      {minus.length > 0 && (
        <section aria-label="Stok minus">
          <GroupLabel aside={`${minus.length} bahan`}>Minus, perlu dicek</GroupLabel>
          <Table caption="Stok minus" rows={minus} />
        </section>
      )}
      {rest.length > 0 && (
        <section aria-label="Stok ada" className={minus.length > 0 ? "" : "xl:col-span-2"}>
          <GroupLabel aside={`${rest.length} bahan`}>Sisa stok</GroupLabel>
          {minus.length > 0 || rest.length < 2 ? (
            <Table caption="Sisa stok" rows={rest} />
          ) : (
            <div className="space-y-4 xl:space-y-0 xl:grid xl:grid-cols-2 xl:gap-4 xl:items-start">
              <Table caption="Sisa stok" rows={rest.slice(0, half)} />
              <Table caption="Sisa stok, lanjutan" rows={rest.slice(half)} />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
