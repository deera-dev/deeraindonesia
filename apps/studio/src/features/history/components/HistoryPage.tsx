import { Button } from "@deera/shared/components/aurum";
import { useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Clock, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "../../../shared/components/AppShell";
import { Card } from "../../../shared/components/ui/Card";
import { Input } from "../../../shared/components/ui/Field";
import { totalPages, useGenerationSets } from "../hooks";
import { HistorySetRow } from "./HistorySetRow";
import { UngeneratedStrip } from "./UngeneratedStrip";

export default function HistoryPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const navigate = useNavigate();
  const { sets, total, loading, error } = useGenerationSets(search, page);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const pages = totalPages(total);

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="font-display text-2xl text-aurum-text">Hasil Foto</h1>
        <p className="mt-1 text-sm text-aurum-text-muted">
          Semua set foto yang pernah digenerate. Pilih satu untuk melihat dan mengolah hasilnya.
        </p>
      </div>

      <div className="relative mb-4 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-aurum-text-muted" />
        <Input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Cari kode produk atau nomor sampel..."
          aria-label="Cari hasil foto"
          className="pl-9"
        />
      </div>

      <UngeneratedStrip
        query={searchInput}
        onOpened={(setId) => navigate({ to: "/hasil-foto/$setId", params: { setId } })}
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
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            {sets.map((set) => (
              <HistorySetRow key={set.id} set={set} />
            ))}
          </div>

          {pages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-aurum-text-muted">
              <span>
                {total} hasil foto · halaman {page + 1} dari {pages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Sebelumnya
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= pages - 1}
                  onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
                >
                  Berikutnya
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
