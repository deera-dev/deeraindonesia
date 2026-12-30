import {
  ConfirmDialog,
  EmptyState,
  FilterBar,
  type Period,
  PeriodPicker,
  periodRange,
  Tabs,
} from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { highlightRecord, useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useEffect, useMemo, useRef, useState } from "react";
import type { LocalSale } from "../../../lib/db";
import Struk from "../../../shared/components/Struk";
import { buildReturView, returGroupOf } from "../../../shared/lib/returUtils";
import { FotoCantikModal } from "../../foto-cantik";
import { saleWords } from "../../kasir/suggest";
import { KeepList } from "../../keep";
import { PelangganRiwayatModal } from "../../pelanggan";
import { type ReturPart, useCreateReturs, useDeleteSale, useSalesReport } from "../../penjualan";
import { SuratJalanModal } from "../../surat-jalan";
import { searchSales, widerPeriod } from "../utils";
import EditSale from "./EditSale";
import ReturModal from "./ReturModal";
import SaleDetail from "./SaleDetail";
import SaleList from "./SaleList";
import SalesSummaryLine from "./SalesSummaryLine";
import SaleTable from "./SaleTable";

type Tab = "transaksi" | "keep";
type Buyer = { id?: string | null; nama?: string | null; no_hp?: string | null };

export default function PenjualanPage() {
  const [tab, setTab] = useState<Tab>("transaksi");
  const [period, setPeriod] = useState<Period>(() => periodRange("hari-ini"));
  const { sales, returs, loading, reload } = useSalesReport(`${period.from}:${period.to}`) as {
    sales: LocalSale[];
    returs: LocalSale[];
    loading: boolean;
    reload: () => void;
  };
  const returView = useMemo(() => buildReturView(sales, returs), [sales, returs]);
  const viewOf = returView.viewOf;
  const [search, setSearch] = useState("");
  const words = useMemo(() => saleWords(sales), [sales]);
  const shownSales = useMemo(() => searchSales(sales, search), [sales, search]);
  const wider = widerPeriod(period);

  const createReturs = useCreateReturs();
  const deleteSale = useDeleteSale();

  const [detail, setDetail] = useState<LocalSale | null>(null);
  const [strukSale, setStrukSale] = useState<LocalSale | null>(null);
  const [fotoSale, setFotoSale] = useState<LocalSale | null>(null);
  const [suratJalanSale, setSuratJalanSale] = useState<LocalSale | null>(null);
  const [returSale, setReturSale] = useState<LocalSale | null>(null);
  const [editSale, setEditSale] = useState<LocalSale | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LocalSale | null>(null);
  const [buyer, setBuyer] = useState<Buyer | null>(null);
  const [returSaving, setReturSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const wide = useWideScreen(TABLE_WIDTH);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [wantedSale, setWantedSale] = useState<string | null>(null);

  useSearchTarget("/penjualan", ({ tab: nextTab, date, open }) => {
    if (nextTab === "keep") {
      setTab("keep");
      if (open) highlightRecord(open);
    } else if (date && open) {
      setTab("transaksi");
      setSearch("");
      setPeriod({ preset: "pilih", from: date, to: date });
      setWantedSale(open);
    }
  });

  useEffect(() => {
    if (!wantedSale) return;
    const sale = sales.find((s) => (s.supabase_id ?? `local-${s.id}`) === wantedSale);
    if (!sale) return;
    setDetail(sale);
    setWantedSale(null);
  }, [wantedSale, sales]);

  const openStruk = (sale: LocalSale) => setStrukSale(returView.strukOf(sale));
  const openRetur = (sale: LocalSale) => setReturSale(viewOf(sale));

  // Beside an open detail the list and the tabs stay in reach.
  function openDetail(sale: LocalSale) {
    setBuyer(null);
    setDetail(sale);
  }

  function changeTab(next: Tab) {
    setTab(next);
    setDetail(null);
    setBuyer(null);
  }

  async function handleRetur(parts: ReturPart[]) {
    setReturSaving(true);
    try {
      await createReturs(parts);
      setReturSale(null);
      setDetail(null);
      toast.success(
        parts.length > 1
          ? `Retur dari ${parts.length} transaksi dicatat, stok sudah kembali.`
          : "Retur dicatat, stok sudah kembali.",
      );
      reload();
    } catch (err) {
      toast.error(friendlyError("mencatat retur", err));
    }
    setReturSaving(false);
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteSale(deleteTarget as LocalSale);
      setDeleteTarget(null);
      toast.success("Transaksi dihapus.");
      reload();
    } catch (err) {
      toast.error(friendlyError("menghapus transaksi", err));
    }
    setDeleting(false);
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-aurum-bg">
      <h1 className="sr-only">Penjualan</h1>
      <div className="contents lg:flex lg:flex-wrap lg:items-center lg:gap-x-4 lg:gap-y-1 lg:shrink-0 lg:px-4 lg:pb-1">
        <div className="-my-1 shrink-0 lg:my-0 lg:[&>*]:mx-0 lg:[&>*]:!max-w-full">
          <Tabs
            tabs={[
              { value: "transaksi", label: "Transaksi" },
              { value: "keep", label: "Keep" },
            ]}
            value={tab}
            onChange={changeTab}
            label="Jenis penjualan"
          />
        </div>
        {tab === "transaksi" && (
          <div className="px-4 pb-2 shrink-0 lg:flex-1 lg:min-w-[560px] lg:p-0">
            <FilterBar
              search={search}
              onSearch={setSearch}
              placeholder="Cari pembeli atau kode"
              words={words}
            >
              {wide && <PeriodPicker value={period} onChange={setPeriod} />}
            </FilterBar>
          </div>
        )}
      </div>

      {tab === "keep" ? (
        <div className="flex flex-col flex-1 min-h-0 px-4">
          <KeepList onPaid={reload} />
        </div>
      ) : (
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 pb-6">
          {!wide && <PeriodPicker value={period} onChange={setPeriod} />}
          <SalesSummaryLine sales={sales} found={search.trim() ? shownSales.length : null} />
          {loading ? (
            <p className="text-center text-base text-aurum-text-muted py-16">Memuat...</p>
          ) : shownSales.length > 0 && wide ? (
            <SaleTable
              sales={shownSales}
              viewOf={viewOf}
              openSale={detail}
              onOpen={openDetail}
              onStruk={openStruk}
              onRetur={openRetur}
            />
          ) : shownSales.length > 0 ? (
            <SaleList
              sales={shownSales}
              viewOf={viewOf}
              onOpen={setDetail}
              onStruk={openStruk}
              onRetur={openRetur}
            />
          ) : (
            <EmptyState
              message={
                search.trim()
                  ? `Tidak ada transaksi yang cocok dengan "${search.trim()}" di periode ini.`
                  : "Belum ada transaksi di periode ini."
              }
              action={
                search.trim() && wider
                  ? { label: `Cari di ${wider.label}`, onClick: () => setPeriod(wider.period) }
                  : undefined
              }
            />
          )}
          <BackToTop scrollEl={scrollRef} threshold={150} />
        </div>
      )}

      <SaleDetail
        sale={detail}
        view={detail ? viewOf(detail) : undefined}
        onClose={() => setDetail(null)}
        onStruk={openStruk}
        onFoto={(s) => setFotoSale(viewOf(s))}
        onSuratJalan={(s) => setSuratJalanSale(viewOf(s))}
        onRetur={openRetur}
        onEdit={setEditSale}
        onDelete={setDeleteTarget}
        onBuyer={(s) =>
          setBuyer(
            s.pelanggan_id
              ? { id: s.pelanggan_id, nama: s.buyer_name, no_hp: s.buyer_hp }
              : { nama: s.buyer_name },
          )
        }
      />

      {strukSale && <Struk sale={strukSale} onClose={() => setStrukSale(null)} />}
      {fotoSale && <FotoCantikModal sale={fotoSale} onClose={() => setFotoSale(null)} />}
      {suratJalanSale && (
        <SuratJalanModal sale={suratJalanSale} onClose={() => setSuratJalanSale(null)} />
      )}
      {returSale && (
        <ReturModal
          sale={returSale}
          onClose={() => setReturSale(null)}
          onConfirm={handleRetur}
          saving={returSaving}
          canCombine
        />
      )}
      {editSale && (
        <EditSale sale={editSale} onClose={() => setEditSale(null)} onChanged={reload} />
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus transaksi?"
        message={
          returGroupOf(deleteTarget)
            ? "Retur ini gabungan dari beberapa transaksi. Yang dihapus cuma bagian ini, bagian lainnya tetap ada. Ini tidak bisa dibatalkan."
            : "Stok dikembalikan dan transaksi dihapus permanen. Ini tidak bisa dibatalkan."
        }
        confirmLabel="Ya, Hapus"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
      {buyer && (
        <PelangganRiwayatModal
          pelanggan={buyer}
          onClose={() => {
            setBuyer(null);
            reload();
          }}
        />
      )}
    </div>
  );
}
