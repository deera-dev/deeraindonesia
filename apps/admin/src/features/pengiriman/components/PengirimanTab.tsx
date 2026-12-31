import {
  EmptyState,
  type Period,
  PeriodPicker,
  periodRange,
  RowList,
} from "@deera/shared/components/aurum";
import { highlightRecord, useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast, useToastStore } from "@deera/shared/features/toast/hooks";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import type { Pelanggan } from "../../pelanggan/schema";
import { downloadSuratJalan, useDeletePengiriman, usePengiriman } from "../hooks";
import type { Pengiriman } from "../schema";
import DaftarPenerimaModal from "./DaftarPenerimaModal";
import DeleteConfirmModal from "./DeleteConfirmModal";
import PengirimanCard from "./PengirimanCard";
import PengirimanForm from "./PengirimanForm";
import PengirimanTable from "./PengirimanTable";
import SuratJalanPengiriman from "./SuratJalanPengiriman";

export default function PengirimanTab({
  creating,
  onCreating,
}: {
  creating: boolean;
  onCreating: (creating: boolean) => void;
}) {
  const [period, setPeriod] = useState<Period>(() => periodRange("bulan-ini"));
  const [editTarget, setEditTarget] = useState<Pengiriman | null>(null);
  const [oldSuratJalan, setOldSuratJalan] = useState<Pengiriman | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Pengiriman | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [showDaftarPenerima, setShowDaftarPenerima] = useState(false);
  const [prefillPelanggan, setPrefillPelanggan] = useState<Pelanggan | null>(null);

  const asTable = useWideScreen();
  const { pengirimanList, loading, reload } = usePengiriman(period.from, period.to);
  const deletePengiriman = useDeletePengiriman();

  useSearchTarget("/stok/ekspedisi", ({ date, open, create }) => {
    if (create) onCreating(true);
    if (date) setPeriod({ preset: "pilih", from: date, to: date });
    if (open) highlightRecord(open);
  });

  function handleFormSaved(pengiriman: Pengiriman) {
    onCreating(false);
    setEditTarget(null);
    setPrefillPelanggan(null);
    reload();
    useToastStore
      .getState()
      .push("success", `Pengiriman ${pengiriman.pengiriman_no} berhasil disimpan.`, {
        action: { label: "Surat Jalan", onClick: () => void downloadSuratJalan(pengiriman) },
        duration: 10000,
      });
  }

  function handlePickFromDaftarPenerima(p: Pelanggan) {
    setShowDaftarPenerima(false);
    setPrefillPelanggan(p);
    onCreating(true);
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      await deletePengiriman(deleteTarget);
      setDeleteTarget(null);
      toast.success("Pengiriman dihapus.");
      reload();
    } catch (err: unknown) {
      toast.error(friendlyError("menghapus pengiriman", err));
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <>
      <div className="px-4 pt-2 pb-4 md:px-8 xl:px-10 2xl:px-12">
        <PeriodPicker value={period} onChange={setPeriod} />
        <div className="flex items-center justify-between gap-3 font-body text-sm font-semibold text-aurum-text-muted">
          <span>{loading ? "" : `${pengirimanList.length} pengiriman`}</span>
          <button
            type="button"
            onClick={() => setShowDaftarPenerima(true)}
            className="min-h-11 font-bold text-aurum-text underline underline-offset-4"
          >
            Daftar Penerima
          </button>
        </div>

        {loading && (
          <p className="py-12 text-center font-body text-base text-aurum-text-muted">
            Memuat data...
          </p>
        )}
        {!loading && pengirimanList.length === 0 && (
          <EmptyState
            message="Belum ada pengiriman"
            action={{ label: "Buat pengiriman", onClick: () => onCreating(true) }}
          />
        )}
        {asTable && pengirimanList.length > 0 && (
          <PengirimanTable
            list={pengirimanList}
            onSuratJalan={downloadSuratJalan}
            onOldSuratJalan={setOldSuratJalan}
            onEdit={setEditTarget}
            onDelete={setDeleteTarget}
          />
        )}
        {!asTable && (
          <RowList>
            {pengirimanList.map((pengiriman) => (
              <PengirimanCard
                key={pengiriman.id}
                pengiriman={pengiriman}
                onSuratJalan={downloadSuratJalan}
                onOldSuratJalan={setOldSuratJalan}
                onEdit={setEditTarget}
                onDelete={setDeleteTarget}
              />
            ))}
          </RowList>
        )}
      </div>

      {creating && (
        <PengirimanForm
          prefillPelanggan={prefillPelanggan}
          previous={pengirimanList}
          onClose={() => {
            onCreating(false);
            setPrefillPelanggan(null);
          }}
          onSaved={handleFormSaved}
        />
      )}

      {showDaftarPenerima && (
        <DaftarPenerimaModal
          onPick={handlePickFromDaftarPenerima}
          onClose={() => setShowDaftarPenerima(false)}
        />
      )}

      {editTarget && (
        <PengirimanForm
          initialData={editTarget}
          previous={pengirimanList}
          onClose={() => setEditTarget(null)}
          onSaved={(pengiriman) => {
            setEditTarget(null);
            reload();
            toast.success(`Pengiriman ${pengiriman.pengiriman_no} diperbarui.`);
          }}
        />
      )}

      {oldSuratJalan && (
        <SuratJalanPengiriman pengiriman={oldSuratJalan} onClose={() => setOldSuratJalan(null)} />
      )}

      {deleteTarget && (
        <DeleteConfirmModal
          pengiriman={deleteTarget}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTarget(null)}
          loading={deleteLoading}
        />
      )}
    </>
  );
}
