import {
  EmptyState,
  ErrorState,
  FilterBar,
  Modal,
  PhotoRow,
  RowList,
  RowMeta,
} from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useMemo, useState } from "react";
import WaButton from "../../../shared/components/WaButton";
import type { Pelanggan } from "../schema";
import { applyPelangganFilter, matchesSearch, PELANGGAN_FILTERS } from "../utils";
import PelangganTable from "./PelangganTable";

function FilterModal({
  open,
  value,
  onPick,
  onClose,
}: {
  open: boolean;
  value: string;
  onPick: (key: string) => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} title="Saring pelanggan" onClose={onClose}>
      <div className="flex flex-col gap-2">
        {PELANGGAN_FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={value === f.key}
            onClick={() => onPick(f.key)}
            className={`min-h-11 px-4 rounded-lg border text-left font-body text-base transition ${
              value === f.key
                ? "border-aurum-accent bg-aurum-accent-soft text-aurum-accent font-semibold"
                : "border-aurum-border bg-aurum-surface text-aurum-text hover:border-aurum-accent"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>
    </Modal>
  );
}

export default function PelangganList({
  pelanggan,
  loading,
  error,
  selectedId,
  onOpen,
}: {
  pelanggan: Pelanggan[];
  loading: boolean;
  error: Error | null;
  /** Customer whose detail stands beside the list. */
  selectedId?: string | null;
  onOpen: (p: Pelanggan) => void;
}) {
  const showTable = useWideScreen(TABLE_WIDTH);
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState("semua");
  const [filterOpen, setFilterOpen] = useState(false);

  const filtered = useMemo(
    () => applyPelangganFilter(pelanggan, filterMode).filter((p) => matchesSearch(p, search)),
    [pelanggan, search, filterMode],
  );
  const activeLabel = PELANGGAN_FILTERS.find((f) => f.key === filterMode)?.label;
  const activeFilters =
    filterMode !== "semua" && activeLabel ? [{ key: filterMode, label: activeLabel }] : [];

  if (loading) {
    return (
      <p className="font-body text-base text-aurum-text-muted text-center py-20">
        Memuat pelanggan...
      </p>
    );
  }
  if (error) {
    return (
      <ErrorState message="Daftar pelanggan gagal dimuat. Periksa internet lalu buka lagi halaman ini." />
    );
  }
  if (pelanggan.length === 0) {
    return (
      <EmptyState message="Belum ada pelanggan. Pelanggan baru ditambahkan dari halaman Pelanggan di POS." />
    );
  }

  return (
    <div className="space-y-4">
      <FilterBar
        search={search}
        onSearch={setSearch}
        placeholder="Cari nama atau no HP"
        words={pelanggan.map((p) => p.nama)}
        onOpenFilter={() => setFilterOpen(true)}
        activeFilters={activeFilters}
        onRemoveFilter={() => setFilterMode("semua")}
      />
      {filtered.length === 0 ? (
        <EmptyState
          message="Pelanggan tidak ditemukan."
          action={
            search || filterMode !== "semua"
              ? {
                  label: "Hapus pencarian",
                  onClick: () => {
                    setSearch("");
                    setFilterMode("semua");
                  },
                }
              : undefined
          }
        />
      ) : showTable ? (
        <PelangganTable pelanggan={filtered} selectedId={selectedId} onOpen={onOpen} />
      ) : (
        <RowList className="sm:grid-cols-2">
          {filtered.map((p) => (
            <PhotoRow
              key={p.id}
              showPhoto={false}
              className="pl-4"
              title={p.nama}
              onOpen={() => onOpen(p)}
              action={<WaButton nama={p.nama} noHp={p.no_hp} />}
            >
              {p.no_hp && <RowMeta>{p.no_hp}</RowMeta>}
              {p.alamat && <RowMeta>{p.alamat}</RowMeta>}
              <span className="block font-body text-sm font-bold text-aurum-accent underline underline-offset-4">
                Lihat belanjaan
              </span>
            </PhotoRow>
          ))}
        </RowList>
      )}
      <FilterModal
        open={filterOpen}
        value={filterMode}
        onPick={(key) => {
          setFilterMode(key);
          setFilterOpen(false);
        }}
        onClose={() => setFilterOpen(false)}
      />
    </div>
  );
}
