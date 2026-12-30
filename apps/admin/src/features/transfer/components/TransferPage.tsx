import {
  Button,
  EmptyState,
  PageHeader,
  type Period,
  PeriodPicker,
  periodRange,
  Tabs,
} from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { useAuth } from "@deera/shared/features/auth/hooks";
import { useProducts } from "@deera/shared/features/products/hooks";
import { highlightRecord, useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import {
  useApproveTransfer,
  useDeleteTransfer,
  usePendingTransferCount,
  useRejectTransfer,
  useTransfers,
} from "@deera/shared/features/transfers/hooks";
import type { Transfer, TransferStatus } from "@deera/shared/features/transfers/schema";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import GroupChips from "../../../shared/components/GroupChips";
import type { TransferSeed } from "../useTransferForm";
import ConfirmModal, { type ConfirmType } from "./ConfirmModal";
import SuratJalan from "./SuratJalan";
import TransferCard from "./TransferCard";
import TransferDetail from "./TransferDetail";
import TransferForm from "./TransferForm";

type FormTarget = { initialData?: Transfer; duplicateData?: TransferSeed };

type StatusTab = "all" | TransferStatus;

const PAGE = 40;
const ANY_DATE: Period = { preset: "pilih", from: "", to: "" };

export default function TransferPage() {
  const { user } = useAuth();
  const router = useRouter({ warn: false });
  const routeSearch = (router?.state.location.search ?? {}) as { baru?: unknown; tab?: unknown };
  const [statusTab, setStatusTab] = useState<StatusTab>(
    routeSearch.tab === "pending" ? "pending" : "all",
  );
  const [limit, setLimit] = useState(PAGE);
  const [period, setPeriod] = useState<Period>(() => periodRange("bulan-ini"));
  const [form, setForm] = useState<FormTarget | null>(() =>
    routeSearch.baru !== undefined ? {} : null,
  );
  const [openId, setOpenId] = useState<string | null>(null);
  const besideList = useWideScreen();
  const [suratJalan, setSuratJalan] = useState<Transfer | null>(null);
  const [confirm, setConfirm] = useState<{ type: ConfirmType; transfer: Transfer } | null>(null);
  const [busy, setBusy] = useState(false);

  const isWaiting = statusTab === "pending";
  const hasPeriod = statusTab === "approved" || statusTab === "rejected";
  const { transfers, loading, reload } = useTransfers(
    statusTab,
    hasPeriod ? period.from || null : null,
    hasPeriod ? period.to || null : null,
  );
  const pendingCount = usePendingTransferCount();
  const { products } = useProducts();
  const photos = useMemo(
    () => new Map((products ?? []).map((p) => [p.kode, p.image] as const)),
    [products],
  );
  // A waiting transfer always shows, however old: the badge counts them all.
  const shown = transfers.filter((t, i) => i < limit || t.status === "pending");
  const opened = transfers.find((t) => t.id === openId);

  const approve = useApproveTransfer();
  const reject = useRejectTransfer();
  const remove = useDeleteTransfer();

  useSearchTarget("/stok/transfer", ({ tab, date, open, create }) => {
    if (create) setForm({});
    if (tab) {
      setStatusTab(tab as StatusTab);
      setPeriod(date ? { preset: "pilih", from: date, to: date } : ANY_DATE);
    }
    if (open) {
      setOpenId(open);
      highlightRecord(open);
    }
  });

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true);
    try {
      await action();
      setConfirm(null);
      setOpenId(null);
      toast.success(done);
      reload();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function handleConfirm(data?: { reason: string }) {
    if (!confirm) return;
    const { type, transfer } = confirm;
    if (type === "delete") return run(() => remove(transfer), "Transfer dihapus.");
    return run(
      () => reject(transfer, data?.reason ?? ""),
      `Transfer ${transfer.transfer_no} ditolak.`,
    );
  }

  function handleSaved(transfer: Transfer) {
    const wasEdit = !!form?.initialData;
    setForm(null);
    if (!wasEdit) setSuratJalan(transfer);
    toast.success(
      wasEdit
        ? `Transfer ${transfer.transfer_no} diperbarui.`
        : `Surat jalan ${transfer.transfer_no} berhasil dibuat.`,
    );
    reload();
  }

  function duplicate(transfer: Transfer) {
    setOpenId(null);
    setForm({
      duplicateData: {
        from_location: transfer.to_location,
        to_location: transfer.from_location,
        notes: `Salin & balik dari ${transfer.transfer_no}`,
        items: (transfer.items ?? []).map(({ kode, size, warna, qty }) => ({
          kode,
          size,
          warna,
          qty,
        })),
      },
    });
  }

  const isCreator = (t: Transfer) => user?.email === t.created_by;

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-bg">
        <PageHeader
          title="Transfer Stok"
          count={pendingCount}
          action={
            <Button size="sm" onClick={() => setForm({})} aria-label="Transfer Baru">
              + Transfer
            </Button>
          }
        />
        <GroupChips />
        <Tabs
          label="Status transfer"
          value={statusTab}
          onChange={(tab) => {
            setStatusTab(tab);
            setOpenId(null);
          }}
          tabs={[
            { value: "all", label: "Semua" },
            { value: "pending", label: "Menunggu", count: pendingCount },
            { value: "approved", label: "Disetujui" },
            { value: "rejected", label: "Ditolak" },
          ]}
        />
      </header>

      <div className="px-4 pb-4 md:px-8 xl:px-10 2xl:px-12 space-y-3">
        {hasPeriod && <PeriodPicker value={period} onChange={setPeriod} />}
        {loading ? (
          <p className="py-12 text-center font-body text-sm text-aurum-text-muted">
            Memuat data...
          </p>
        ) : transfers.length === 0 ? (
          <EmptyState
            message={isWaiting ? "Tidak ada transfer yang menunggu." : "Belum ada transfer"}
            action={isWaiting ? { label: "Buat transfer", onClick: () => setForm({}) } : undefined}
          />
        ) : (
          <div className="grid grid-cols-1 gap-2 items-start md:grid-cols-2 lg:grid-cols-[repeat(auto-fill,minmax(300px,1fr))]">
            {shown.map((transfer) => (
              <TransferCard
                key={transfer.id}
                transfer={transfer}
                photos={photos}
                isCreator={isCreator(transfer)}
                selected={besideList && transfer.id === openId}
                onOpen={(t) => setOpenId(t.id)}
                onReject={(t) => setConfirm({ type: "reject", transfer: t })}
                onDelete={(t) => setConfirm({ type: "delete", transfer: t })}
                onEdit={(t) => setForm({ initialData: t })}
                onSuratJalan={setSuratJalan}
                onDuplicate={duplicate}
              />
            ))}
          </div>
        )}
        {shown.length < transfers.length && (
          <Button variant="ghost" className="w-full" onClick={() => setLimit((n) => n + PAGE)}>
            Tampilkan lebih banyak
          </Button>
        )}
      </div>

      {opened && (
        <TransferDetail
          transfer={opened}
          isCreator={isCreator(opened)}
          loading={busy}
          onApprove={() =>
            run(
              () => approve(opened),
              `Transfer ${opened.transfer_no} disetujui. Stok sudah berpindah.`,
            )
          }
          onReject={() => setConfirm({ type: "reject", transfer: opened })}
          onSuratJalan={() => {
            setOpenId(null);
            setSuratJalan(opened);
          }}
          onDuplicate={() => duplicate(opened)}
          onClose={() => setOpenId(null)}
        />
      )}
      {form && <TransferForm {...form} onClose={() => setForm(null)} onSaved={handleSaved} />}
      {suratJalan && <SuratJalan transfer={suratJalan} onClose={() => setSuratJalan(null)} />}
      {confirm && (
        <ConfirmModal
          type={confirm.type}
          transfer={confirm.transfer}
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
          loading={busy}
        />
      )}

      <BackToTop />
    </main>
  );
}
