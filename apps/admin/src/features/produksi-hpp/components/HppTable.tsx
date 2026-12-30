import {
  DataTable,
  OverflowMenu,
  PhotoThumb,
  RowMeta,
  TableItem,
} from "@deera/shared/components/aurum";
import type { HppTemplate } from "../schema";
import { fmtRp, hasHpp } from "../utils";
import { bahanNames, type HppRowHandlers, hppMenu } from "./hppRow";

/** Every HPP on a laptop: the same facts as the phone's rows, in columns. */
export default function HppTable({
  templates,
  photos,
  selectedKode,
  onOpen,
  ...handlers
}: HppRowHandlers & {
  templates: HppTemplate[];
  photos: Map<string, string | null>;
  selectedKode?: string | null;
  onOpen: (tpl: HppTemplate) => void;
}) {
  return (
    <DataTable
      caption="Semua HPP"
      rows={templates}
      rowKey={(t) => t.kode_produk}
      selectedKey={selectedKode}
      onOpen={onOpen}
      openLabel={(t) => `Lihat HPP ${t.kode_produk}`}
      columns={[
        {
          key: "kode",
          label: "Kode",
          cell: (t) => (
            <TableItem photo={<PhotoThumb photo={photos.get(t.kode_produk)} tiny />}>
              <span className="whitespace-nowrap">{t.kode_produk}</span>
            </TableItem>
          ),
        },
        {
          key: "hpp",
          label: "HPP",
          align: "right",
          cell: (t) =>
            hasHpp(t) ? (
              <span className="font-extrabold whitespace-nowrap">{fmtRp(t.total_hpp)}</span>
            ) : (
              <RowMeta tone="warning">Belum diisi</RowMeta>
            ),
        },
        {
          key: "bahan",
          label: "Bahan",
          grow: true,
          cell: (t) => <RowMeta>{bahanNames(t)}</RowMeta>,
        },
      ]}
      actions={(t) => (
        <OverflowMenu label={`Aksi lain untuk ${t.kode_produk}`} items={hppMenu(t, handlers)} />
      )}
    />
  );
}
