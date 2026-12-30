import { Button, FilterBar, PhotoGrid } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { Card } from "../../../shared/components/ui/Card";
import { totalPages, useEnsureProductSet, useGenerationSets } from "../hooks";
import { HistorySetRow } from "./HistorySetRow";
import { CollageToggle, UngeneratedRow } from "./UngeneratedRow";

export default function HistoryPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [collage, setCollage] = useState(false);
  const navigate = useNavigate();
  const { ensureSet, ensuring, ensuringKode } = useEnsureProductSet();
  const { sets, total, loading, error } = useGenerationSets(search, page);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  async function openCollage(kode: string) {
    try {
      const setId = await ensureSet(kode);
      navigate({ to: "/hasil-foto/$setId", params: { setId } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membuka produk. Coba lagi.");
    }
  }

  const pages = totalPages(total);

  return (
    <>
      <div className="lg:mb-3 lg:flex lg:items-center lg:gap-6">
        <h1 className="mb-3 font-display text-[26px] leading-tight text-aurum-text lg:mb-0">
          Hasil Foto
        </h1>

        <div className="mb-2 max-w-xl lg:mb-0 lg:flex-1">
          <FilterBar
            search={searchInput}
            onSearch={setSearchInput}
            placeholder="Cari kode atau nomor sampel"
          />
        </div>
      </div>

      <UngeneratedRow
        query={searchInput}
        title={collage ? "Pilih produk buat kolase" : undefined}
        busyKode={ensuring ? ensuringKode : null}
        onPick={collage ? openCollage : undefined}
        action={<CollageToggle on={collage} onToggle={() => setCollage((v) => !v)} />}
      />

      {error ? (
        <p className="text-sm text-aurum-danger">
          Hasil foto gagal dimuat. Coba muat ulang halaman.
        </p>
      ) : loading ? (
        <p className="text-sm text-aurum-text-muted">Memuat...</p>
      ) : sets.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <Clock className="h-8 w-8 text-aurum-text-muted" />
          <p className="text-sm text-aurum-text-muted">
            {search
              ? `Tidak ada hasil foto yang cocok dengan "${search}".`
              : "Belum ada hasil foto."}
          </p>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          <PhotoGrid columns={2}>
            {sets.map((set) => (
              <HistorySetRow key={set.id} set={set} />
            ))}
          </PhotoGrid>

          {pages > 1 && (
            <div className="flex items-center justify-between gap-3 text-sm text-aurum-text-muted lg:justify-start lg:gap-6">
              <span>
                {page + 1} / {pages} · {total} hasil foto
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page === 0}
                  aria-label="Sebelumnya"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= pages - 1}
                  aria-label="Berikutnya"
                  onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
