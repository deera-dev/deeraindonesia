import { OneLineChips } from "@deera/shared/components/aurum";
import { highlightRecord, useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import type { Pelanggan } from "../../pelanggan/schema";
import { useDeletePengiriman, usePengiriman } from "../hooks";
import type { Pengiriman } from "../schema";
import DaftarPenerimaModal from "./DaftarPenerimaModal";
import DeleteConfirmModal from "./DeleteConfirmModal";
import PengirimanCard from "./PengirimanCard";
import PengirimanForm from "./PengirimanForm";
import SuratJalanPengiriman from "./SuratJalanPengiriman";

function resolveDateRange(
  preset: string,
  customFrom: string,
  customTo: string,
): { from: string | null; to: string | null } {
  const now = new Date();
  const todayStr = now.toISOString().split("T")[0]!;
  if (preset === "today") return { from: todayStr, to: todayStr };
  if (preset === "week") {
    const d = new Date(now);
    d.setDate(d.getDate() - 6);
    return { from: d.toISOString().split("T")[0]!, to: todayStr };
  }
  if (preset === "month") {
    const d = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: d.toISOString().split("T")[0]!, to: todayStr };
  }
  if (preset === "custom") return { from: customFrom || todayStr, to: customTo || todayStr };
  return { from: null, to: null };
}

export default function PengirimanTab() {
  const [datePreset, setDatePreset] = useState("month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Pengiriman | null>(null);
  const [suratJalan, setSuratJalan] = useState<Pengiriman | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Pengiriman | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [showDaftarPenerima, setShowDaftarPenerima] = useState(false);
  const [prefillPelanggan, setPrefillPelanggan] = useState<Pelanggan | null>(null);

  const { from: dateFrom, to: dateTo } = resolveDateRange(datePreset, customFrom, customTo);
  const { pengirimanList, loading, reload } = usePengiriman(dateFrom, dateTo);
  const deletePengiriman = useDeletePengiriman();

  useSearchTarget("/stok/ekspedisi", ({ date, open, create }) => {
    if (create) setShowForm(true);
    if (date) {
      setDatePreset("custom");
      setCustomFrom(date);
      setCustomTo(date);
    }
    if (open) highlightRecord(open);
  });

  function handleFormSaved(pengiriman: Pengiriman) {
    setShowForm(false);
    setEditTarget(null);
    setPrefillPelanggan(null);
    reload();
    toast.success(`Pengiriman ${pengiriman.pengiriman_no} berhasil disimpan.`);
    setSuratJalan(pengiriman);
  }

  function handlePickFromDaftarPenerima(p: Pelanggan) {
    setShowDaftarPenerima(false);
    setPrefillPelanggan(p);
    setShowForm(true);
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
      <div className="px-4 pt-4 md:px-8 xl:px-10 2xl:px-12">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <p className="text-xs text-aurum-text-muted">
            Surat jalan untuk pengiriman ke ekspedisi.
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowDaftarPenerima(true)}
              className="px-4 py-2.5 font-body text-sm text-aurum-accent border border-aurum-accent hover:bg-aurum-accent/10 transition"
            >
              Daftar Penerima
            </button>
            <button
              onClick={() => setShowForm(true)}
              className="px-4 py-2.5 font-body text-sm text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition"
            >
              + Pengiriman
            </button>
          </div>
        </div>

        <div className="space-y-2 mt-3">
          <OneLineChips
            mode="pressed"
            label="Rentang tanggal"
            value={datePreset}
            onChange={setDatePreset}
            items={[
              { value: "today", label: "Hari Ini" },
              { value: "week", label: "7 Hari" },
              { value: "month", label: "Bulan Ini" },
              { value: "custom", label: "Custom" },
            ]}
          />
          {datePreset === "custom" && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="border border-aurum-border bg-aurum-surface text-aurum-text text-xs px-2 py-1 focus:outline-none focus:border-aurum-accent"
              />
              <span className="text-xs text-aurum-text-muted">—</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="border border-aurum-border bg-aurum-surface text-aurum-text text-xs px-2 py-1 focus:outline-none focus:border-aurum-accent"
              />
            </div>
          )}
        </div>
      </div>

      <div className="px-4 py-4 md:px-8 xl:px-10 2xl:px-12 space-y-3 md:space-y-0 md:grid md:grid-cols-2 md:gap-3 xl:grid-cols-3 2xl:grid-cols-4">
        {loading && (
          <p className="text-center text-sm text-aurum-text-muted py-12">Memuat data...</p>
        )}

        {!loading && pengirimanList.length === 0 && (
          <div className="text-center py-16 md:col-span-full">
            <p className="text-sm text-aurum-text-muted/70">Belum ada pengiriman</p>
            <button
              onClick={() => setShowForm(true)}
              className="mt-4 px-6 py-3 bg-aurum-accent text-aurum-on-accent text-sm font-semibold hover:bg-aurum-accent-hover transition"
            >
              + Buat Pengiriman Pertama
            </button>
          </div>
        )}

        {pengirimanList.map((pengiriman) => (
          <PengirimanCard
            key={pengiriman.id}
            pengiriman={pengiriman}
            onSuratJalan={setSuratJalan}
            onEdit={setEditTarget}
            onDelete={setDeleteTarget}
          />
        ))}
      </div>

      {showForm && (
        <PengirimanForm
          prefillPelanggan={prefillPelanggan}
          onClose={() => {
            setShowForm(false);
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
          onClose={() => setEditTarget(null)}
          onSaved={(pengiriman) => {
            setEditTarget(null);
            reload();
            toast.success(`Pengiriman ${pengiriman.pengiriman_no} diperbarui.`);
          }}
        />
      )}

      {suratJalan && (
        <SuratJalanPengiriman pengiriman={suratJalan} onClose={() => setSuratJalan(null)} />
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
