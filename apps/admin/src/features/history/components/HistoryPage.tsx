import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  type Period,
  PeriodPicker,
  periodRange,
} from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useMemo, useState } from "react";
import AdminBottomNav from "../../../shared/components/AdminBottomNav";
import AdminSidebar from "../../../shared/components/AdminSidebar";
import GroupChips from "../../../shared/components/GroupChips";
import { useDeleteHistory, useHistory } from "../hooks";
import type { HistoryEntry, HistorySnapshot } from "../schema";
import { formatTime, getMeta, groupByDate, summarizeHistory } from "../utils";
import HistoryDetailModal from "./HistoryDetailModal";

export default function HistoryPage() {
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

  function requestDelete(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    setConfirmDeleteId(id);
  }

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

      <header className="sticky top-0 z-30 bg-aurum-surface border-b-2 border-aurum-border shadow-sm">
        <PageHeader title="Riwayat Perubahan" />
        <GroupChips />

        <div className="px-4 py-3 md:px-8 space-y-2">
          <PeriodPicker value={period} onChange={setPeriod} />
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Kategori"
              className="h-11 px-3 rounded-lg text-sm border border-aurum-border bg-aurum-surface text-aurum-text focus:outline-none focus:border-aurum-accent transition cursor-pointer"
            >
              <option value="all">Semua Kategori</option>
              <option value="produk">Produk</option>
              <option value="produksi">Produksi</option>
              <option value="transfer">Transfer</option>
              <option value="stok">Stok</option>
              <option value="pelanggan">Pelanggan</option>
            </select>

            {!loading && (
              <span className="ml-auto text-xs text-aurum-text-muted">{history.length} entri</span>
            )}
          </div>
        </div>
      </header>

      <div className="px-4 py-6 md:px-8 xl:px-10 2xl:px-12">
        {loading && (
          <p className="font-editorial text-sm text-aurum-text-muted text-center py-20">
            Memuat riwayat...
          </p>
        )}
        {error && <ErrorState message={friendlyError("memuat riwayat", error)} onRetry={reload} />}
        {!loading && !error && history.length === 0 && (
          <EmptyState message="Belum ada perubahan di periode ini. Coba pilih periode lain." />
        )}

        {!loading &&
          !error &&
          groups.map((group) => (
            <div key={group.key} className="mb-8">
              <div className="flex items-center gap-3 mb-3">
                <span className="font-editorial text-[11px] tracking-[0.15em] uppercase text-aurum-text-muted flex-shrink-0">
                  {group.label}
                </span>
                <div className="flex-1 h-px bg-aurum-border" />
              </div>

              <div className="flex flex-col gap-1 xl:grid xl:grid-cols-2 2xl:grid-cols-3 xl:gap-2">
                {group.items.map((item) => {
                  const meta = getMeta(item.action);
                  const hasDiff = !!(item.before_snapshot || item.snapshot);
                  const isDeleting = !!deleting[item.id];
                  const snapshot = item.snapshot as HistorySnapshot | null;

                  return (
                    <div
                      key={item.id}
                      onClick={hasDiff ? () => setModalItem(item) : undefined}
                      className={`flex items-stretch bg-aurum-surface border border-aurum-border overflow-hidden transition ${hasDiff ? "cursor-pointer active:bg-aurum-bg" : ""}`}
                    >
                      <div className="w-1 flex-shrink-0" style={{ backgroundColor: meta.color }} />

                      <div className="flex-1 min-w-0 flex items-center gap-3 px-3 py-3">
                        <span
                          className={`flex-shrink-0 self-start mt-0.5 px-2 py-0.5 text-[10px] tracking-[0.1em] uppercase border font-editorial leading-relaxed ${meta.badgeCls}`}
                        >
                          {meta.label}
                        </span>
                        <div className="flex-1 min-w-0">
                          {item.action?.startsWith("pelanggan-") ? (
                            <>
                              <p className="font-headline text-aurum-accent text-base leading-tight truncate">
                                {item.nama || snapshot?.nama || "—"}
                              </p>
                              <p className="font-editorial text-xs text-aurum-text-muted truncate mt-0.5">
                                {[snapshot?.no_hp, snapshot?.alamat].filter(Boolean).join(" · ") ||
                                  "—"}
                              </p>
                            </>
                          ) : (
                            <>
                              <p className="font-headline text-aurum-accent text-base leading-tight truncate">
                                {item.kode}
                              </p>
                              <p className="font-editorial text-xs text-aurum-text-muted truncate mt-0.5">
                                {item.nama || snapshot?.nama || "—"}
                              </p>
                            </>
                          )}
                          {summarizeHistory(item) && (
                            <p
                              className="font-editorial text-[11px] text-aurum-text mt-1 line-clamp-2"
                              data-testid="history-detail"
                            >
                              {summarizeHistory(item)}
                            </p>
                          )}
                        </div>
                        <div className="flex-shrink-0 text-right hidden sm:block">
                          <p className="font-editorial text-xs text-aurum-text tabular-nums">
                            {formatTime(item.changed_at)}
                          </p>
                          {item.user_name && (
                            <p className="font-editorial text-[10px] text-aurum-text-muted mt-0.5 truncate max-w-[90px]">
                              {item.user_name}
                            </p>
                          )}
                        </div>
                        <div className="flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={(e) => requestDelete(item.id, e)}
                            disabled={isDeleting}
                            className="w-11 h-11 flex items-center justify-center text-aurum-text-muted hover:text-aurum-danger active:text-aurum-danger transition disabled:opacity-40 text-base"
                            title="Hapus"
                            aria-label="Hapus entri"
                          >
                            {isDeleting ? "·" : "×"}
                          </button>
                        </div>
                      </div>

                      {hasDiff && (
                        <div className="flex-shrink-0 flex items-center px-2.5 border-l border-aurum-border text-aurum-text-muted text-xs">
                          →
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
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
      <AdminSidebar />
      <AdminBottomNav />
      <BackToTop />
    </main>
  );
}
