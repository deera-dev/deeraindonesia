import { EmptyState, Input, Modal } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { formatHarga } from "@deera/shared/lib/constants";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { useMemo, useState } from "react";
import type { LocalSale } from "../../../lib/db";
import { buildReturView } from "../../../shared/lib/returUtils";
import { effectiveQty, formatTime } from "../../../shared/lib/salesUtils";
import type { SaleItem } from "../../../shared/types";
import { ReturModal } from "../../daftar-penjualan";
import { useSalesReport } from "../../penjualan";
import type { ExchangeInput } from "../schema";

const LABELS = LOCATION_LABELS as Record<string, string | undefined>;

const PRESETS: { key: string; label: string }[] = [
  { key: "today", label: "Hari ini" },
  { key: "week", label: "7 hari" },
  { key: "month", label: "Bulan ini" },
];

export default function TukarTambahModal({
  onClose,
  onConfirm,
}: {
  onClose: () => void;
  onConfirm: (exchange: ExchangeInput) => void;
}) {
  useBackButtonClose(true, onClose);
  const [preset, setPreset] = useState("week");
  const [search, setSearch] = useState("");
  const [pickedSale, setPickedSale] = useState<LocalSale | null>(null);

  const { sales, returs, loading } = useSalesReport(preset) as {
    sales: LocalSale[];
    returs?: LocalSale[];
    loading: boolean;
  };
  const { viewOf } = useMemo(() => buildReturView(sales, returs ?? []), [sales, returs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (s.type === "retur") return false;
      if (!(viewOf(s).items ?? []).some((i) => (effectiveQty(i) ?? 0) > 0)) return false;
      if (!q) return true;
      const buyerMatch = (s.buyer_name ?? "").toLowerCase().includes(q);
      const kodeMatch = (s.items ?? []).some((i) => (i.kode ?? "").toLowerCase().includes(q));
      return buyerMatch || kodeMatch;
    });
  }, [sales, search, viewOf]);

  function handleReturConfirm(items: SaleItem[], total: number) {
    onConfirm({ originalSale: pickedSale && viewOf(pickedSale), pickedSale, items, total });
  }

  if (pickedSale) {
    return (
      <ReturModal
        sale={viewOf(pickedSale)}
        onClose={() => setPickedSale(null)}
        onConfirm={handleReturConfirm}
        saving={false}
      />
    );
  }

  return (
    <Modal open title="Tukar Tambah" onClose={onClose}>
      <div className="space-y-3 font-body">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Periode">
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              aria-pressed={preset === p.key}
              onClick={() => setPreset(p.key)}
              className={`min-h-11 px-4 rounded-full text-sm font-semibold border transition ${
                preset === p.key
                  ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
                  : "bg-aurum-surface border-aurum-border text-aurum-text hover:border-aurum-accent"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <Input
          type="search"
          aria-label="Cari transaksi"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama pembeli atau kode barang"
        />

        {loading ? (
          <p className="text-center text-sm text-aurum-text-muted py-10">Memuat transaksi...</p>
        ) : filtered.length === 0 ? (
          <EmptyState message="Tidak ada transaksi di periode ini." />
        ) : (
          <div className="space-y-2">
            {filtered.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setPickedSale(s)}
                className="w-full text-left rounded-xl border border-aurum-border hover:border-aurum-accent transition px-4 py-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-base font-semibold text-aurum-text truncate">
                      {s.buyer_name || "Tanpa nama"}
                    </p>
                    <p className="text-sm text-aurum-text-muted">
                      {formatTime(s.created_at)} · {LABELS[s.location] ?? s.location}
                    </p>
                  </div>
                  <p className="text-base font-semibold text-aurum-text flex-shrink-0">
                    Rp {formatHarga(viewOf(s).total)}
                  </p>
                </div>
                <p className="text-sm text-aurum-text-muted mt-1 truncate">
                  {(s.items ?? [])
                    .map((i) => `${(i.kode ?? "").toUpperCase()} · ${i.size ?? ""}`)
                    .join(", ")}
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
