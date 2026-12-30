import {
  type ChipItem,
  ChipSelect,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  GroupLabel,
  PageHeader,
  type Period,
  PeriodPicker,
  periodRange,
  RowList,
} from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useMemo, useState } from "react";
import GroupChips from "../../../shared/components/GroupChips";
import { useDeleteHistory, useHistory } from "../hooks";
import type { HistoryEntry } from "../schema";
import { groupByDate } from "../utils";
import HistoryDetailModal from "./HistoryDetailModal";
import HistoryRow from "./HistoryRow";
import HistoryTable from "./HistoryTable";

const CATEGORIES: ChipItem<string>[] = [
  { value: "all", label: "Semua" },
  { value: "produk", label: "Produk" },
  { value: "produksi", label: "Produksi" },
  { value: "transfer", label: "Transfer" },
  { value: "stok", label: "Stok" },
  { value: "pelanggan", label: "Pelanggan" },
];

export default function HistoryPage() {
  const showTable = useWideScreen(TABLE_WIDTH);
  const [period, setPeriod] = useState<Period>(() => periodRange("7-hari"));
  const [category, setCategory] = useState("all");
  const [modalItem, setModalItem] = useState<HistoryEntry | null>(null);
  const [deleting, setDeleting] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useBackButtonClose(!!confirmDeleteId, () => setConfirmDeleteId(null));

  const { history, loading, error, reload } = useHistory({
    dateFrom: period.from || null,
    dateTo: period.to || null,
    category,
  });
  const deleteHistory = useDeleteHistory();
  const groups = useMemo(() => groupByDate(history), [history]);

  async function handleConfirmDelete() {
    const id = confirmDeleteId;
    if (!id) return;
    setConfirmDeleteId(null);
    setDeleting((prev) => ({ ...prev, [id]: true }));
    try {
      await deleteHistory(id);
      if (modalItem?.id === id) setModalItem(null);
      reload();
    } catch (err: unknown) {
      toast.error(friendlyError("menghapus riwayat", err));
    } finally {
      setDeleting((prev) => ({ ...prev, [id]: false }));
    }
  }

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <HistoryDetailModal item={modalItem} onClose={() => setModalItem(null)} />

      <header className="sticky top-0 z-30 bg-aurum-bg">
        <PageHeader title="Riwayat Perubahan" count={loading ? undefined : history.length} />
      </header>
      <GroupChips />

      <div className="px-4 pt-3 pb-6 md:px-8 xl:px-10 2xl:px-12 space-y-2">
        <div className="space-y-2 lg:space-y-0 lg:pb-2 lg:flex lg:flex-wrap lg:items-start lg:gap-x-8 lg:gap-y-2">
          <PeriodPicker value={period} onChange={setPeriod} />
          <div className="lg:flex-auto lg:min-w-0">
            <ChipSelect
              label="Kategori"
              items={CATEGORIES}
              value={category}
              onChange={setCategory}
            />
          </div>
        </div>

        {loading && (
          <p className="font-body text-base text-aurum-text-muted text-center py-20">
            Memuat riwayat...
          </p>
        )}
        {error && <ErrorState message={friendlyError("memuat riwayat", error)} onRetry={reload} />}
        {!loading && !error && history.length === 0 && (
          <EmptyState message="Belum ada perubahan di periode ini. Coba pilih periode lain." />
        )}

        {!loading && !error && showTable && groups.length > 0 && (
          <HistoryTable
            groups={groups}
            deleting={deleting}
            selectedId={modalItem?.id}
            onOpen={setModalItem}
            onDelete={setConfirmDeleteId}
          />
        )}
        {!loading &&
          !error &&
          !showTable &&
          groups.map((group) => (
            <section key={group.key}>
              <GroupLabel aside={`${group.items.length} perubahan`}>{group.label}</GroupLabel>
              <RowList>
                {group.items.map((item) => (
                  <HistoryRow
                    key={item.id}
                    item={item}
                    deleting={!!deleting[item.id]}
                    onOpen={setModalItem}
                    onDelete={setConfirmDeleteId}
                  />
                ))}
              </RowList>
            </section>
          ))}
      </div>

      <ConfirmDialog
        open={!!confirmDeleteId}
        title="Hapus entri riwayat?"
        message="Entri ini akan dihapus permanen dan tidak bisa dikembalikan."
        confirmLabel="Hapus"
        danger
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteId(null)}
      />
      <BackToTop />
    </main>
  );
}
