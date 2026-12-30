import { Button, Modal, Tabs } from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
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
import SampelItemRow from "./SampelItemRow";

type DetailTab = "kunjungan" | "riwayat" | "belum-dikirim";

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
  // Beside the store list and the map there is only room for a third column on a big screen.
  const docked = useWideScreen(1700);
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
    <>
      <Modal
        open
        dock={docked}
        size={docked ? "default" : "wide"}
        title={toko.nama}
        onClose={onClose}
        footer={
          <div className="w-full flex flex-wrap items-center gap-2">
            {onDelete && (
              <Button variant="ghost" size="sm" onClick={() => onDelete(toko)}>
                Hapus
              </Button>
            )}
            {onEdit && (
              <Button variant="outline" size="sm" onClick={() => onEdit(toko)}>
                Ubah
              </Button>
            )}
            <Button className="flex-1" onClick={() => setShowKirim(true)}>
              + Kirim Sampel
            </Button>
          </div>
        }
      >
        <div className="mb-3">
          <SosmedLinks items={parseSosmed(toko.media_sosial, toko.nama)} />
          <p className="text-sm text-aurum-text-muted mt-0.5">
            Dikirim: {summary.counts.dikirim} · Diambil: {summary.counts.dipilih} · Tidak diambil:{" "}
            {summary.counts.tidakDipilih}
            {summary.counts.pending > 0 ? ` · Menunggu: ${summary.counts.pending}` : ""}
          </p>
        </div>

        <div className="-mx-5 mb-2">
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

        {tab === "kunjungan" && (
          <div className="-mx-5">
            <KunjunganRiwayat tokoId={toko.id} />
          </div>
        )}

        {isLoading && tab !== "kunjungan" && (
          <p className="text-sm text-aurum-text-muted py-8 text-center">Memuat...</p>
        )}

        {!isLoading && tab === "riwayat" && (
          <div className="-mx-5 divide-y divide-aurum-border">
            {ordered.length === 0 && (
              <p className="text-sm text-aurum-text-muted py-8 text-center px-4">
                Belum pernah kirim sampel ke toko ini. Mulai lewat "+ Kirim Sampel".
              </p>
            )}
            {ordered.map((item) => (
              <SampelItemRow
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
          <div className="-mx-5 divide-y divide-aurum-border">
            {summary.belumDikirim.length === 0 && (
              <p className="text-sm text-aurum-text-muted py-8 text-center px-4">
                Semua produk katalog sudah pernah dikirim ke toko ini.
              </p>
            )}
            {summary.belumDikirim.map((p) => (
              <div key={p.kode} className="flex items-center gap-3 px-5 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-aurum-text truncate">
                    {p.kode}
                  </span>
                </span>
              </div>
            ))}
          </div>
        )}
      </Modal>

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
    </>
  );
}
