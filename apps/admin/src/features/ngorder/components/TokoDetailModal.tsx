import { Button, Tabs } from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useState } from "react";
import SosmedLinks from "../../../shared/components/SosmedLinks";
import {
  parseSosmed,
  summarizeTokoItems,
  useTokoItemsQuery,
  useUpdateItemStatusMutation,
} from "../hooks";
import type { ItemStatus, SampelKirimanItem, Toko } from "../schema";
import KirimSampelModal from "./KirimSampelModal";
import KunjunganRiwayat from "./KunjunganRiwayat";

const SECTION_STYLE: Record<ItemStatus, string> = {
  dipilih: "bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-400",
  tidak_dipilih: "bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400",
  pending: "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400",
};

type DetailTab = "kunjungan" | "riwayat" | "belum-dikirim";

function ItemRow({
  item,
  onMarkDipilih,
  onMarkTidakDipilih,
  onUndo,
  busy,
}: {
  item: SampelKirimanItem;
  onMarkDipilih: (item: SampelKirimanItem) => void;
  onMarkTidakDipilih: (item: SampelKirimanItem) => void;
  onUndo: (item: SampelKirimanItem) => void;
  busy: boolean;
}) {
  return (
    <div className={`flex items-center gap-3 px-4 py-2.5 ${SECTION_STYLE[item.status] ?? ""}`}>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold truncate">{item.kode}</span>
        {item.nama && <span className="block text-xs opacity-70 truncate">{item.nama}</span>}
      </span>
      {item.status === "pending" ? (
        <div className="flex gap-2 flex-shrink-0">
          <button
            type="button"
            disabled={busy}
            onClick={() => onMarkTidakDipilih(item)}
            className="min-h-11 px-3 text-sm font-body border border-current rounded-lg disabled:opacity-40"
          >
            Tidak diambil
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onMarkDipilih(item)}
            className="min-h-11 px-3 text-sm font-semibold font-body bg-current rounded-lg disabled:opacity-40"
          >
            <span className="text-white">Diambil</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => onUndo(item)}
          className="flex-shrink-0 min-h-11 px-2 text-sm underline opacity-70 hover:opacity-100 disabled:opacity-30"
        >
          Kembalikan
        </button>
      )}
    </div>
  );
}

export default function TokoDetailModal({
  toko,
  onClose,
  onEdit,
  onDelete,
}: {
  toko: Toko;
  onClose: () => void;
  onEdit: (t: Toko) => void;
  onDelete: (t: Toko) => void;
}) {
  useBackButtonClose(true, onClose);
  const products = useProducts().products ?? [];
  const { data: items = [], isLoading } = useTokoItemsQuery(toko.id);
  const updateMutation = useUpdateItemStatusMutation(toko.id);
  const [showKirim, setShowKirim] = useState(false);
  const [tab, setTab] = useState<DetailTab>("kunjungan");

  const summary = summarizeTokoItems(items, products);

  function setStatus(item: SampelKirimanItem, status: ItemStatus) {
    updateMutation.mutate({ itemId: item.id, status });
  }

  const ordered = [...summary.pending, ...summary.dipilih, ...summary.tidakDipilih].sort((a, b) =>
    a.kode.localeCompare(b.kode),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-xl text-aurum-text truncate">{toko.nama}</h2>
            <SosmedLinks items={parseSosmed(toko.media_sosial, toko.nama)} />
            <p className="text-xs text-aurum-text-muted mt-0.5">
              Dikirim: {summary.counts.dikirim} · Diambil: {summary.counts.dipilih} · Tidak diambil:{" "}
              {summary.counts.tidakDipilih}
              {summary.counts.pending > 0 ? ` · Menunggu: ${summary.counts.pending}` : ""}
            </p>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <button
              type="button"
              aria-label="Tutup"
              onClick={onClose}
              className="text-aurum-text-muted hover:text-aurum-text text-2xl w-8 h-8 flex items-center justify-center"
            >
              ×
            </button>
          </div>
        </div>

        <div className="flex-shrink-0">
          <Tabs<DetailTab>
            label="Bagian detail toko"
            value={tab}
            onChange={setTab}
            tabs={[
              { value: "kunjungan", label: "Kunjungan" },
              { value: "riwayat", label: "Sampel", count: summary.counts.dikirim },
              {
                value: "belum-dikirim",
                label: "Belum Dikirim",
                count: summary.counts.belumDikirim,
              },
            ]}
          />
        </div>

        <div className="flex-1 overflow-y-auto">
          {tab === "kunjungan" && <KunjunganRiwayat tokoId={toko.id} />}

          {isLoading && tab !== "kunjungan" && (
            <p className="text-sm text-aurum-text-muted py-8 text-center">Memuat...</p>
          )}

          {!isLoading && tab === "riwayat" && (
            <div className="divide-y divide-aurum-border">
              {ordered.length === 0 && (
                <p className="text-sm text-aurum-text-muted py-8 text-center px-4">
                  Belum pernah kirim sampel ke toko ini. Mulai lewat "+ Kirim Sampel".
                </p>
              )}
              {ordered.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  busy={updateMutation.isPending}
                  onMarkDipilih={(it) => setStatus(it, "dipilih")}
                  onMarkTidakDipilih={(it) => setStatus(it, "tidak_dipilih")}
                  onUndo={(it) => setStatus(it, "pending")}
                />
              ))}
            </div>
          )}

          {!isLoading && tab === "belum-dikirim" && (
            <div className="divide-y divide-aurum-border">
              {summary.belumDikirim.length === 0 && (
                <p className="text-sm text-aurum-text-muted py-8 text-center px-4">
                  Semua produk katalog sudah pernah dikirim ke toko ini.
                </p>
              )}
              {summary.belumDikirim.map((p) => (
                <div key={p.kode} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-aurum-text truncate">
                      {p.kode}
                    </span>
                    <span className="block text-xs text-aurum-text-muted truncate">{p.nama}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex-shrink-0 border-t border-aurum-border p-3 flex flex-wrap items-center gap-2">
          {onDelete && (
            <Button variant="ghost" size="sm" onClick={() => onDelete(toko)}>
              Hapus
            </Button>
          )}
          {onEdit && (
            <Button variant="outline" size="sm" onClick={() => onEdit(toko)}>
              Ubah Toko
            </Button>
          )}
          <Button className="flex-1" onClick={() => setShowKirim(true)}>
            + Kirim Sampel
          </Button>
        </div>
      </div>

      {showKirim && (
        <KirimSampelModal
          toko={toko}
          statusByKode={summary.latestByKode}
          onClose={() => setShowKirim(false)}
          onCreated={() => {
            setShowKirim(false);
            setTab("riwayat");
          }}
        />
      )}
    </div>
  );
}
