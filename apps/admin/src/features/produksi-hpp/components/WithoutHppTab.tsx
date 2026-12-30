import {
  Button,
  EmptyState,
  FilterBar,
  Fold,
  PhotoRow,
  RowList,
  RowMeta,
} from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import { fmtDay, type KodeWithoutHpp } from "../utils";

const SHOWN = 30;

/** Codes that still need an HPP, the ones already cut on top. */
export default function WithoutHppTab({
  cut,
  notCut,
  photos,
  onFill,
}: {
  cut: KodeWithoutHpp[];
  notCut: KodeWithoutHpp[];
  photos: Map<string, string | null>;
  onFill: (kode: string) => void;
}) {
  const [search, setSearch] = useState("");
  const isWide = useWideScreen(TABLE_WIDTH);
  const q = search.trim().toLowerCase();
  const found = (list: KodeWithoutHpp[]) => list.filter((k) => k.kode.toLowerCase().includes(q));
  const rows = (list: KodeWithoutHpp[], variant: "primary" | "outline") => (
    <RowList>
      {found(list)
        .slice(0, SHOWN)
        .map((k) => (
          <PhotoRow
            key={k.kode}
            photo={photos.get(k.kode)}
            title={k.kode}
            action={
              <Button
                size="sm"
                variant={variant}
                aria-label={`Isi HPP ${k.kode}`}
                onClick={() => onFill(k.kode)}
              >
                Isi HPP
              </Button>
            }
          >
            <RowMeta>
              {k.tanggal !== null || k.pcs > 0
                ? `Dipotong ${k.pcs} pcs${k.tanggal ? `, ${fmtDay(k.tanggal)}` : ""}`
                : "Belum dipotong"}
            </RowMeta>
          </PhotoRow>
        ))}
    </RowList>
  );
  const more = (list: KodeWithoutHpp[]) =>
    found(list).length > SHOWN && (
      <p className="mt-2 px-1 font-body text-sm text-aurum-text-muted">
        Masih ada {found(list).length - SHOWN} kode lagi, cari pakai kodenya.
      </p>
    );

  return (
    <div className="space-y-3">
      {cut.length + notCut.length > 5 && (
        <FilterBar
          search={search}
          onSearch={setSearch}
          placeholder="Cari kode"
          words={[...cut, ...notCut].map((k) => k.kode)}
        />
      )}
      {cut.length === 0 ? (
        <EmptyState message="Semua yang udah dipotong udah ada HPPnya." />
      ) : found(cut).length === 0 ? (
        <EmptyState message="Nggak ada kode dipotong yang cocok." />
      ) : (
        <div>
          {rows(cut, "primary")}
          {more(cut)}
        </div>
      )}
      {found(notCut).length > 0 && (
        <Fold
          key={q === "" ? "all" : "found"}
          title="Belum dipotong"
          summary={`${found(notCut).length} kode`}
          defaultOpen={q !== "" || isWide}
        >
          <div className="-mx-2">
            {rows(notCut, "outline")}
            {more(notCut)}
          </div>
        </Fold>
      )}
    </div>
  );
}
