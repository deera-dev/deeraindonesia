import { ChipSelect, EmptyState, FilterBar, RowList } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import { useBahanItems } from "../hooks";
import type { BahanItemRow, BahanTable, StatusBayar } from "../schema";
import { filterBahanItems, fmtRp, sumBelumLunas } from "../utils";
import BahanRow from "./BahanRow";
import BahanTableView from "./BahanTable";

const PAGE = 40;

/** Every purchase or loan, newest first. */
export default function BahanListTab({
  table,
  initialSearch,
  onNew,
  onOpen,
}: {
  table: BahanTable;
  initialSearch: string;
  onNew: () => void;
  onOpen: (table: BahanTable, row: BahanItemRow) => void;
}) {
  const isPinjam = table === "bahan_pinjam";
  const { items, loading } = useBahanItems(table);
  const [search, setSearch] = useState(initialSearch);
  const [status, setStatus] = useState<StatusBayar | "semua">("semua");
  const [limit, setLimit] = useState(PAGE);
  const shown = filterBahanItems(items, status, search);
  const unpaid = sumBelumLunas(items);
  const isTable = useWideScreen(TABLE_WIDTH);

  if (loading) {
    return <p className="py-10 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>;
  }
  if (items.length === 0) {
    return (
      <EmptyState
        message={isPinjam ? "Belum ada bahan pinjam." : "Belum ada pembelian bahan."}
        action={{ label: isPinjam ? "+ Pinjam" : "+ Beli", onClick: onNew }}
      />
    );
  }
  return (
    <div className="space-y-3">
      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder={isPinjam ? "Cari bahan, kode, nama" : "Cari bahan atau kode"}
        words={items.map((b) => b.nama_bahan)}
      >
        <ChipSelect<StatusBayar | "semua">
          label="Status bayar"
          value={status}
          onChange={setStatus}
          items={[
            { value: "semua", label: "Semua" },
            { value: "belum", label: "Belum lunas" },
            { value: "lunas", label: "Lunas" },
          ]}
        />
      </FilterBar>
      {unpaid > 0 && status !== "lunas" && (
        <p className="px-1 font-body text-sm font-semibold text-aurum-text-muted">
          Belum lunas {fmtRp(unpaid)}
        </p>
      )}
      {shown.length === 0 && <EmptyState message="Nggak ada yang cocok." />}
      {isTable && shown.length > 0 && (
        <BahanTableView
          caption={isPinjam ? "Bahan pinjam" : "Pembelian bahan"}
          bills={shown.slice(0, limit).map((row) => ({ table, row }))}
          onOpen={onOpen}
        />
      )}
      {!isTable && (
        <RowList>
          {shown.slice(0, limit).map((row) => (
            <BahanRow
              key={row.id}
              row={row}
              isPinjam={isPinjam}
              onOpen={() => onOpen(table, row)}
            />
          ))}
        </RowList>
      )}
      {shown.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + PAGE)}
          className="w-full min-h-11 font-body text-sm font-bold text-aurum-accent underline underline-offset-2"
        >
          Tampilkan lagi, sisa {shown.length - limit}
        </button>
      )}
    </div>
  );
}
