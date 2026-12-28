import { Button, Tabs } from "@deera/shared/components/aurum";
import { useAuth } from "@deera/shared/features/auth/hooks";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { Merge, Plus } from "lucide-react";
import { useState } from "react";
import ProduksiLayout from "../../../shared/components/ProduksiLayout";
import { useBahanItems, useDeleteBahan, useSaveBahan, useToggleLunas } from "../hooks";
import type { BahanItemRow, BahanTable, StatusBayar } from "../schema";
import { filterBahanItems, findRelatedPinjamRows, fmtRp, sumBelumLunas, TABS } from "../utils";
import BahanCard from "./BahanCard";
import BahanForm from "./BahanForm";
import MergeDupeModal from "./MergeDupeModal";
import Modal from "./Modal";
import PembelianBulkForm from "./PembelianBulkForm";
import PinjamBulkForm from "./PinjamBulkForm";
import StokPanel from "./StokPanel";
import SuratJalanPinjamModal from "./SuratJalanPinjamModal";
import TagihanBulanPanel from "./TagihanBulanPanel";

type BahanTab = "pembelian" | "pinjam" | "stok";

export default function ProduksiBahanPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<BahanTab>("pembelian");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<BahanItemRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BahanItemRow | null>(null);
  const [suratJalan, setSuratJalan] = useState<BahanItemRow[] | null>(null);
  const [filterStatus, setFilterStatus] = useState<StatusBayar | "semua">("semua");
  const [search, setSearch] = useState("");
  const [showMerge, setShowMerge] = useState(false);

  useBackButtonClose(!!deleteTarget, () => setDeleteTarget(null));

  useSearchTarget("/produksi/bahan", ({ tab, q, create }) => {
    if (!tab) return;
    setActiveTab(tab as BahanTab);
    setSearch(q ?? "");
    setFilterStatus("semua");
    if (create) {
      setEditing(null);
      setShowForm(true);
    }
  });

  const table: BahanTable = activeTab === "pinjam" ? "bahan_pinjam" : "bahan_pembelian";
  const { items, loading } = useBahanItems(table);
  const saveBahan = useSaveBahan(table);
  const toggleLunas = useToggleLunas(table);
  const deleteBahan = useDeleteBahan(table);

  async function handleSave(payload: Partial<BahanItemRow> | Partial<BahanItemRow>[]) {
    const meta = {
      created_by: user?.email,
      created_by_name: user?.user_metadata?.full_name ?? user?.email,
    };
    await saveBahan(payload, editing, meta, activeTab);
    toast.success(
      editing
        ? `${editing.nama_bahan ?? editing.kode_bahan ?? "Data"} berhasil diperbarui.`
        : `Data berhasil disimpan.`,
    );
    setShowForm(false);
    setEditing(null);
  }

  async function handleToggleLunas(item: BahanItemRow) {
    await toggleLunas(item);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await deleteBahan(deleteTarget, activeTab);
    toast.success(
      `${deleteTarget.nama_bahan ?? deleteTarget.kode_bahan ?? "Data"} berhasil dihapus.`,
    );
    setDeleteTarget(null);
  }

  const displayed = filterBahanItems(items, filterStatus, search);
  const totalBelum = sumBelumLunas(items);

  function openEdit(i: BahanItemRow) {
    setEditing(i);
    setShowForm(true);
  }

  function openSuratJalan(clicked: BahanItemRow) {
    setSuratJalan(findRelatedPinjamRows(items, clicked));
  }

  const formTitle =
    !editing && activeTab === "pembelian"
      ? "Tambah Pembelian Bahan"
      : !editing && activeTab === "pinjam"
        ? "Tambah Bahan Pinjam"
        : `Edit ${activeTab === "pinjam" ? "Bahan Pinjam" : "Pembelian Bahan"}`;

  return (
    <ProduksiLayout
      headerAction={
        activeTab === "stok" ? null : (
          <Button
            onClick={() => {
              setEditing(null);
              setShowForm(true);
            }}
          >
            <Plus size={18} aria-hidden />
            {activeTab === "pinjam" ? "Tambah Pinjam" : "Tambah Pembelian"}
          </Button>
        )
      }
    >
      <div className="-mx-4 md:-mx-8 xl:-mx-10 2xl:-mx-12 -mt-4 md:-mt-6 mb-5">
        <Tabs
          label="Bagian Bahan"
          tabs={TABS.map(({ key, label }) => ({ value: key as BahanTab, label }))}
          value={activeTab}
          onChange={(key) => {
            setActiveTab(key);
            setSearch("");
            setFilterStatus("semua");
          }}
        />
      </div>

      {activeTab === "stok" ? (
        <StokPanel />
      ) : (
        <>
          {totalBelum > 0 && (
            <div className="mb-4 px-4 py-3 bg-aurum-surface border border-aurum-warning/40 flex items-center justify-between">
              <span className="text-xs font-body text-aurum-warning">Belum Lunas</span>
              <span className="font-bold text-aurum-warning">{fmtRp(totalBelum)}</span>
            </div>
          )}

          <TagihanBulanPanel items={items} status="belum" />
          <TagihanBulanPanel items={items} status="lunas" />

          <div className="flex items-center gap-2 mb-4">
            <input
              type="text"
              placeholder="Cari nama bahan, kode..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1 min-w-0 h-11 px-4 bg-aurum-surface border border-aurum-border text-aurum-text text-sm focus:outline-none focus:border-aurum-accent transition"
            />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as StatusBayar | "semua")}
              aria-label="Filter status"
              className="h-11 px-3 bg-aurum-surface border border-aurum-border text-aurum-text text-sm focus:outline-none focus:border-aurum-accent transition shrink-0"
            >
              <option value="semua">Semua Status</option>
              <option value="belum">Belum Lunas</option>
              <option value="lunas">Lunas</option>
            </select>
            <button
              onClick={() => setShowMerge(true)}
              title="Deteksi dan gabung entri duplikat"
              aria-label="Gabung duplikat"
              className="h-11 w-11 flex items-center justify-center bg-aurum-surface border border-transparent text-aurum-text-muted hover:border-aurum-accent hover:text-aurum-accent transition shrink-0"
            >
              <Merge size={20} aria-hidden />
            </button>
          </div>

          {loading ? (
            <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
          ) : displayed.length === 0 ? (
            <p className="text-sm text-aurum-text-muted text-center py-8">
              {items.length === 0
                ? `Belum ada data ${activeTab === "pinjam" ? "bahan pinjam" : "pembelian bahan"}.`
                : "Tidak ada data yang cocok."}
            </p>
          ) : (
            <div className="space-y-3 md:space-y-0 md:grid md:grid-cols-2 md:gap-3 lg:grid-cols-3 2xl:grid-cols-4">
              {displayed.map((item) => (
                <BahanCard
                  key={item.id}
                  item={item}
                  isPinjam={activeTab === "pinjam"}
                  onEdit={openEdit}
                  onDelete={setDeleteTarget}
                  onToggleLunas={handleToggleLunas}
                  onSuratJalan={openSuratJalan}
                />
              ))}
            </div>
          )}
        </>
      )}

      {showForm && (
        <Modal
          title={formTitle}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
        >
          {activeTab === "pembelian" && !editing ? (
            <PembelianBulkForm onSave={handleSave} onCancel={() => setShowForm(false)} />
          ) : activeTab === "pinjam" && !editing ? (
            <PinjamBulkForm onSave={handleSave} onCancel={() => setShowForm(false)} />
          ) : (
            <BahanForm
              mode={activeTab === "pinjam" ? "pinjam" : "pembelian"}
              initial={editing}
              onSave={handleSave}
              onCancel={() => {
                setShowForm(false);
                setEditing(null);
              }}
            />
          )}
        </Modal>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="absolute inset-0" onClick={() => setDeleteTarget(null)} />
          <div className="relative bg-aurum-surface border border-transparent p-6 w-full max-w-sm space-y-4">
            <p className="font-body text-sm text-aurum-text">Hapus Data</p>
            <p className="text-sm text-aurum-text">
              Hapus <strong>{deleteTarget.nama_bahan}</strong>? Data tidak bisa dikembalikan.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setDeleteTarget(null)}
                className="flex-1 py-3 font-body text-sm border border-aurum-border text-aurum-text transition"
              >
                Batal
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 py-3 font-body text-sm text-white bg-aurum-danger hover:bg-aurum-danger transition"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {showMerge && (
        <MergeDupeModal
          table={activeTab === "pembelian" ? "bahan_pembelian" : "bahan_pinjam"}
          onClose={() => setShowMerge(false)}
        />
      )}

      {suratJalan && (
        <SuratJalanPinjamModal items={suratJalan} onClose={() => setSuratJalan(null)} />
      )}
    </ProduksiLayout>
  );
}
