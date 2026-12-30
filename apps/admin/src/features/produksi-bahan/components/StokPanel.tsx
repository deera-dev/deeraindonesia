import {
  EmptyState,
  FilterBar,
  GroupLabel,
  PhotoRow,
  RowList,
  RowMeta,
} from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import { useStokBahan } from "../hooks";
import type { StokBahanRow } from "../schema";
import { fmtJumlah, splitStok } from "../utils";
import StokTable from "./StokTable";

export function stokTone(sisa: number): string {
  if (sisa < 0) return "text-aurum-danger";
  return sisa === 0 ? "text-aurum-warning" : "";
}

function Rows({ rows }: { rows: StokBahanRow[] }) {
  return (
    <RowList>
      {rows.map((r) => (
        <PhotoRow
          key={`${r.nama_bahan}-${r.satuan}`}
          showPhoto={false}
          className="px-4"
          title={r.nama_bahan}
          aside={
            <span className={stokTone(Number(r.stok_sisa))}>
              {fmtJumlah(r.stok_sisa)} {r.satuan}
            </span>
          }
        >
          <RowMeta>
            Masuk {fmtJumlah(r.total_masuk)}, kepakai {fmtJumlah(r.total_keluar)}
          </RowMeta>
        </PhotoRow>
      ))}
    </RowList>
  );
}

export default function StokPanel() {
  const { data, loading } = useStokBahan();
  const [search, setSearch] = useState("");
  const isTable = useWideScreen(TABLE_WIDTH);
  const { minus, rest } = splitStok(data, search);

  if (loading) {
    return <p className="py-10 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>;
  }
  if (data.length === 0) return <EmptyState message="Belum ada data bahan." />;
  return (
    <div>
      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Cari bahan"
        words={data.map((b) => b.nama_bahan)}
      />
      {minus.length === 0 && rest.length === 0 && (
        <EmptyState message="Nggak ada bahan yang cocok." />
      )}
      {isTable && <StokTable minus={minus} rest={rest} />}
      {!isTable && minus.length > 0 && (
        <section aria-label="Stok minus">
          <GroupLabel aside={`${minus.length} bahan`}>Minus, perlu dicek</GroupLabel>
          <Rows rows={minus} />
        </section>
      )}
      {!isTable && rest.length > 0 && (
        <section aria-label="Stok ada">
          <GroupLabel aside={`${rest.length} bahan`}>Sisa stok</GroupLabel>
          <Rows rows={rest} />
        </section>
      )}
    </div>
  );
}
