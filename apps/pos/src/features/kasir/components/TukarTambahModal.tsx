import {
  ChoiceChips,
  EmptyState,
  Input,
  Modal,
  PhotoRow,
  RowMeta,
} from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useFieldPicks } from "@deera/shared/hooks/useFieldPicks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { formatHarga } from "@deera/shared/lib/constants";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { matchWords } from "@deera/shared/lib/suggest";
import { useMemo, useState } from "react";
import type { LocalSale } from "../../../lib/db";
import { buildReturView } from "../../../shared/lib/returUtils";
import { effectiveQty, formatTime } from "../../../shared/lib/salesUtils";
import { ReturModal } from "../../daftar-penjualan";
import { type ReturPart, useSalesReport } from "../../penjualan";
import type { ExchangeInput } from "../schema";
import { saleWords } from "../suggest";

const LABELS = LOCATION_LABELS as Record<string, string | undefined>;

const PRESETS = [
  { value: "today", label: "Hari ini" },
  { value: "week", label: "7 hari" },
  { value: "month", label: "Bulan ini" },
];

export default function TukarTambahModal({
  onClose,
  onConfirm,
  photoOf,
}: {
  onClose: () => void;
  onConfirm: (exchange: ExchangeInput) => void;
  photoOf: (kode: string) => string | null | undefined;
}) {
  useBackButtonClose(true, onClose);
  const wide = useWideScreen(TABLE_WIDTH);
  const [preset, setPreset] = useState("week");
  const [search, setSearch] = useState("");
  const [pickedSale, setPickedSale] = useState<LocalSale | null>(null);

  const { sales, returs, loading } = useSalesReport(preset) as {
    sales: LocalSale[];
    returs?: LocalSale[];
    loading: boolean;
  };
  const { viewOf } = useMemo(() => buildReturView(sales, returs ?? []), [sales, returs]);

  const words = useMemo(() => saleWords(sales), [sales]);
  const searchRef = useFieldPicks(matchWords(words, search));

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

  function handleReturConfirm([part]: ReturPart[]) {
    if (!part) return;
    const { items, total } = part;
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
    <Modal
      open
      compact
      size={wide ? "wide" : "default"}
      title="Tukar Tambah"
      subtitle="Pilih transaksi yang barangnya ditukar"
      onClose={onClose}
    >
      <div className="space-y-3 font-body">
        <Input
          ref={searchRef}
          type="search"
          aria-label="Cari transaksi"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama pembeli atau kode barang"
        />
        <ChoiceChips
          label="Periode"
          hideLabel
          options={PRESETS}
          value={[preset]}
          onToggle={setPreset}
        />

        {loading ? (
          <p className="text-center text-sm text-aurum-text-muted py-10">Memuat transaksi...</p>
        ) : filtered.length === 0 ? (
          <EmptyState message="Tidak ada transaksi di periode ini." />
        ) : (
          <div className="space-y-1 lg:grid lg:grid-cols-2 lg:gap-1.5 lg:space-y-0">
            {filtered.map((s) => {
              const kodes = [...new Set((s.items ?? []).map((i) => i.kode))];
              const more = kodes.length - 1;
              return (
                <PhotoRow
                  key={s.id}
                  className="!bg-aurum-surface-raised"
                  photo={kodes[0] ? photoOf(kodes[0]) : null}
                  badge={more > 0 && `+${more}`}
                  title={s.buyer_name || "Tanpa nama"}
                  aside={`Rp ${formatHarga(viewOf(s).total)}`}
                  onOpen={() => setPickedSale(s)}
                >
                  <RowMeta truncate>
                    {(s.items ?? [])
                      .map((i) => `${(i.kode ?? "").toUpperCase()} ${i.size ?? ""}`)
                      .join(", ")}
                  </RowMeta>
                  <RowMeta>
                    {formatTime(s.created_at)}, {LABELS[s.location] ?? s.location}
                  </RowMeta>
                </PhotoRow>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}
