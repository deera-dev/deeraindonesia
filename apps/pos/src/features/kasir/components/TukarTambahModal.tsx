import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { formatHarga } from "@deera/shared/lib/constants";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { useMemo, useState } from "react";
import type { LocalSale } from "../../../lib/db";
import { formatTime } from "../../../shared/lib/salesUtils";
import type { SaleItem } from "../../../shared/types";
import { ReturModal } from "../../daftar-penjualan";
import { useSalesReport } from "../../penjualan";
import type { ExchangeInput } from "../schema";

const LABELS = LOCATION_LABELS as Record<string, string | undefined>;

const PRESETS: { key: string; label: string }[] = [
  { key: "today", label: "Hari Ini" },
  { key: "week", label: "7 Hari" },
  { key: "month", label: "30 Hari" },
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

  const { sales, loading } = useSalesReport(preset) as { sales: LocalSale[]; loading: boolean };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (s.type === "retur") return false;
      if (!q) return true;
      const buyerMatch = (s.buyer_name ?? "").toLowerCase().includes(q);
      const kodeMatch = (s.items ?? []).some((i) => (i.kode ?? "").toLowerCase().includes(q));
      return buyerMatch || kodeMatch;
    });
  }, [sales, search]);

  function handleReturConfirm(items: SaleItem[], total: number) {
    onConfirm({ originalSale: pickedSale, items, total });
  }

  if (pickedSale) {
    return (
      <ReturModal
        sale={pickedSale}
        onClose={() => setPickedSale(null)}
        onConfirm={handleReturConfirm}
        saving={false}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-2xl">
        <div className="flex items-start justify-between gap-3 px-4 py-4 border-b-2 border-aurum-border flex-shrink-0">
          <div>
            <h2 className="text-xl text-aurum-text">Tukar Tambah</h2>
            <p className="text-xs text-aurum-text-muted mt-1">
              Pilih transaksi lama yang mau diretur, lalu lanjut belanja baru
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex-shrink-0 text-aurum-text-muted hover:text-aurum-text text-2xl leading-none w-8 h-8 flex items-center justify-center"
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>

        <div className="flex-shrink-0 px-4 pt-3 pb-2 space-y-2 border-b border-aurum-border">
          <div className="flex gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPreset(p.key)}
                className={`flex-1 py-2 text-xs tracking-[0.08em] uppercase font-semibold border-2 transition ${
                  preset === p.key
                    ? "border-aurum-accent text-aurum-accent bg-aurum-accent-soft"
                    : "border-aurum-border text-aurum-text-muted hover:border-aurum-accent/50"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pembeli atau kode barang (opsional)..."
            className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
          />
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {loading && (
            <p className="text-center text-sm text-aurum-text-muted py-10">Memuat transaksi...</p>
          )}

          {!loading && filtered.length === 0 && (
            <p className="text-center text-sm text-aurum-text-muted/70 py-10">
              Tidak ada transaksi ditemukan di rentang ini.
            </p>
          )}

          {!loading &&
            filtered.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setPickedSale(s)}
                className="w-full text-left border border-aurum-border hover:border-aurum-accent transition px-3 py-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-aurum-text truncate">
                      {s.buyer_name || "Tanpa nama"}
                    </p>
                    <p className="text-xs text-aurum-text-muted">
                      {formatTime(s.created_at)} · {LABELS[s.location] ?? s.location}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-aurum-text flex-shrink-0">
                    Rp {formatHarga(s.total)}
                  </p>
                </div>
                <p className="text-xs text-aurum-text-muted/70 mt-1 truncate">
                  {(s.items ?? [])
                    .map((i) => `${(i.kode ?? "").toUpperCase()} · ${i.size ?? ""}`)
                    .join(", ")}
                </p>
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}
