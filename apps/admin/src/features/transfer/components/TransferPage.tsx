import { Button, PageHeader } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { useAuth } from "@deera/shared/features/auth/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import {
  useApproveTransfer,
  useDeleteTransfer,
  usePendingTransferCount,
  useRejectTransfer,
  useTransfers,
} from "@deera/shared/features/transfers/hooks";
import type { Transfer, TransferStatus } from "@deera/shared/features/transfers/schema";
import { useState } from "react";
import AdminBottomNav from "../../../shared/components/AdminBottomNav";
import AdminSidebar from "../../../shared/components/AdminSidebar";
import ConfirmModal, { type ConfirmType } from "./ConfirmModal";
import SuratJalan from "./SuratJalan";
import TransferCard from "./TransferCard";
import type { TransferSeed } from "./TransferForm";
import TransferForm from "./TransferForm";

interface ConfirmState {
  type: ConfirmType;
  transfer: Transfer;
  pendingData: { savedTransfer: Transfer } | null;
}

const STATUS_TABS: { key: TransferStatus; label: string }[] = [
  { key: "pending", label: "Menunggu" },
  { key: "approved", label: "Disetujui" },
  { key: "rejected", label: "Ditolak" },
];

function resolveDateRange(
  preset: string,
  customFrom: string,
  customTo: string,
): { from: string | null; to: string | null } {
  const now = new Date();
  const todayStr = now.toISOString().split("T")[0] as string;
  if (preset === "today") return { from: todayStr, to: todayStr };
  if (preset === "week") {
    const d = new Date(now);
    d.setDate(d.getDate() - 6);
    return { from: d.toISOString().split("T")[0] as string, to: todayStr };
  }
  if (preset === "month") {
    const d = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: d.toISOString().split("T")[0] as string, to: todayStr };
  }
  if (preset === "custom") return { from: customFrom || todayStr, to: customTo || todayStr };
  return { from: null, to: null };
}

export default function TransferPage() {
  const { user } = useAuth();
  const [statusTab, setStatusTab] = useState<TransferStatus>("pending");
  const [datePreset, setDatePreset] = useState("month");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Transfer | null>(null);
  const [duplicateSeed, setDuplicateSeed] = useState<TransferSeed | null>(null);
  const [suratJalan, setSuratJalan] = useState<Transfer | null>(null);

  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const { from: dateFrom, to: dateTo } = resolveDateRange(datePreset, customFrom, customTo);
  const { transfers, loading, reload } = useTransfers(statusTab, dateFrom, dateTo);

  const approveHook = useApproveTransfer();
  const rejectHook = useRejectTransfer();
  const deleteHook = useDeleteTransfer();

  function showMsg(text: string) {
    toast.success(text);
  }

  function openConfirm(
    type: ConfirmType,
    transfer: Transfer,
    pendingData: ConfirmState["pendingData"] = null,
  ) {
    setConfirm({ type, transfer, pendingData });
  }

  async function handleConfirm(data?: { reason: string }) {
    if (!confirm) return;
    setConfirmLoading(true);
    try {
      const { type, transfer, pendingData } = confirm;

      if (type === "approve") {
        await approveHook(transfer);
        setConfirm(null);
        showMsg(`✓ Transfer ${transfer.transfer_no} disetujui. Stok sudah berpindah.`);
        reload();
      } else if (type === "reject") {
        await rejectHook(transfer, data?.reason ?? "");
        setConfirm(null);
        showMsg(`Transfer ${transfer.transfer_no} ditolak.`);
        reload();
      } else if (type === "delete") {
        await deleteHook(transfer);
        setConfirm(null);
        showMsg("Transfer dihapus.");
        reload();
      } else if (type === "surat_jalan") {
        setConfirm(null);
        setSuratJalan(pendingData!.savedTransfer);
        showMsg(`Surat jalan ${pendingData!.savedTransfer.transfer_no} berhasil dibuat.`);
        reload();
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setConfirmLoading(false);
    }
  }

  function handleFormSaved(transfer: Transfer) {
    setShowForm(false);
    setEditTarget(null);
    openConfirm("surat_jalan", transfer, { savedTransfer: transfer });
  }

  function handleDuplicate(transfer: Transfer) {
    setDuplicateSeed({
      from_location: transfer.to_location,
      to_location: transfer.from_location,
      notes: `Salin & balik dari ${transfer.transfer_no}`,
      items: (transfer.items ?? []).map(({ kode, size, warna, qty }) => ({
        kode,
        size,
        warna,
        qty,
      })),
    });
  }

  function handleDuplicateSaved(transfer: Transfer) {
    setDuplicateSeed(null);
    openConfirm("surat_jalan", transfer, { savedTransfer: transfer });
  }

  const pendingCount = usePendingTransferCount();

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-surface border-b-2 border-aurum-border shadow-sm">
        <PageHeader
          title="Transfer Stok"
          description={
            pendingCount > 0
              ? `${pendingCount} transfer menunggu disetujui`
              : "Pindahkan stok antar lokasi."
          }
          action={<Button onClick={() => setShowForm(true)}>Transfer Baru</Button>}
        />

        <div className="border-t border-aurum-border px-4 py-2 flex items-center gap-2 flex-wrap">
          {[
            { key: "today", label: "Hari Ini" },
            { key: "week", label: "7 Hari" },
            { key: "month", label: "Bulan Ini" },
            { key: "custom", label: "Custom" },
          ].map((p) => (
            <button
              key={p.key}
              onClick={() => setDatePreset(p.key)}
              className={`px-3 py-1 text-xs font-semibold transition border ${
                datePreset === p.key
                  ? "bg-aurum-accent text-aurum-on-accent border-aurum-accent"
                  : "border-aurum-border text-aurum-text-muted hover:text-aurum-text hover:border-aurum-accent"
              }`}
            >
              {p.label}
            </button>
          ))}
          {datePreset === "custom" && (
            <div className="flex items-center gap-1.5 ml-1">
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

        <div className="flex border-t border-aurum-border">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setStatusTab(tab.key)}
              className={`flex-1 py-2.5 text-xs font-semibold transition border-b-2 ${
                statusTab === tab.key
                  ? "border-aurum-accent text-aurum-accent"
                  : "border-transparent text-aurum-text-muted hover:text-aurum-text"
              }`}
            >
              {tab.label}
              {tab.key === "pending" && pendingCount > 0 && (
                <span className="ml-1 inline-flex items-center justify-center w-4 h-4 text-[9px] font-bold bg-aurum-warning text-white rounded-full">
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </header>

      <>
        <div className="mx-4 mt-4 mb-2 md:mx-8 xl:mx-10 2xl:mx-12 bg-aurum-accent-soft border border-aurum-accent px-4 py-3 text-xs text-aurum-text leading-relaxed">
          <p className="font-semibold mb-1">Cara kerja:</p>
          <p>1. Buat transfer → pilih barang dari stok nyata → surat jalan digenerate</p>
          <p>2. Share surat jalan via WA ke penerima barang</p>
          <p>
            3. Setelah barang diterima → <strong>Approve</strong> → stok langsung berubah
          </p>
        </div>

        {/* BUG FIX (November 2026, laporan admin: tombol BackToTop
              menutupi icon hapus kartu transfer terakhir) — BackToTop
              (packages/shared/components/BackToTop.jsx) melayang 88-136px
              dari bawah layar utk clear AdminBottomNav, tapi <main> di
              bawah cuma reservasi pb-20 (80px) — kurang utk clear BackToTop
              juga. pb-24 TAMBAHAN di sini (bukan ganti pb-20 <main>, itu
              konvensi dipakai 8 halaman admin lain) memberi jarak ekstra
              khusus di bawah daftar transfer ini, supaya kartu terakhir
              (icon hapusnya) tidak pernah ketiban BackToTop. */}
        <div className="px-4 py-4 pb-24 md:pb-4 md:px-8 xl:px-10 2xl:px-12 space-y-3 md:space-y-0 md:grid md:grid-cols-2 md:gap-3 xl:grid-cols-3 2xl:grid-cols-4">
          {loading && (
            <p className="text-center text-sm text-aurum-text-muted py-12">Memuat data...</p>
          )}

          {!loading && transfers.length === 0 && (
            <div className="text-center py-16 md:col-span-full">
              <p className="text-sm text-aurum-text-muted/70">Belum ada transfer</p>
              <button
                onClick={() => setShowForm(true)}
                className="mt-4 px-6 py-3 bg-aurum-accent text-aurum-on-accent text-sm font-semibold hover:bg-aurum-accent-hover transition"
              >
                + Buat Transfer Pertama
              </button>
            </div>
          )}

          {transfers.map((transfer) => (
            <TransferCard
              key={transfer.id}
              transfer={transfer}
              currentUser={user}
              onApprove={(t) => openConfirm("approve", t)}
              onReject={(t) => openConfirm("reject", t)}
              onDelete={(t) => openConfirm("delete", t)}
              onEdit={(t) => setEditTarget(t)}
              onSuratJalan={setSuratJalan}
              onDuplicate={handleDuplicate}
            />
          ))}
        </div>

        {showForm && <TransferForm onClose={() => setShowForm(false)} onSaved={handleFormSaved} />}

        {editTarget && (
          <TransferForm
            initialData={editTarget}
            onClose={() => setEditTarget(null)}
            onSaved={(transfer) => {
              setEditTarget(null);
              showMsg(`Transfer ${transfer.transfer_no} diperbarui.`);
              reload();
            }}
          />
        )}

        {duplicateSeed && (
          <TransferForm
            duplicateData={duplicateSeed}
            onClose={() => setDuplicateSeed(null)}
            onSaved={handleDuplicateSaved}
          />
        )}

        {suratJalan && <SuratJalan transfer={suratJalan} onClose={() => setSuratJalan(null)} />}

        {confirm && (
          <ConfirmModal
            type={confirm.type}
            transfer={confirm.transfer}
            onConfirm={handleConfirm}
            onCancel={() => setConfirm(null)}
            loading={confirmLoading}
          />
        )}
      </>

      <AdminSidebar />
      <AdminBottomNav />
      <BackToTop />
    </main>
  );
}
