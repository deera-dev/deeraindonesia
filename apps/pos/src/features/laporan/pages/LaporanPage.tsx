import BackToTop from "@deera/shared/components/BackToTop";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useMemo, useRef, useState } from "react";
import type { LocalSale } from "../../../lib/db";
import Struk from "../../../shared/components/Struk";
import { localDateStr } from "../../../shared/lib/localDate";
import { buildReturView } from "../../../shared/lib/returUtils";
import type { SaleItem } from "../../../shared/types";
import { FotoCantikModal } from "../../foto-cantik";
import { PelangganRiwayatModal } from "../../pelanggan";
import { useCreateRetur, useDeleteSale, useSalesReport, useUpdateSale } from "../../penjualan";
import { SuratJalanModal } from "../../surat-jalan";
import DeleteConfirm from "../components/DeleteConfirm";
import DetailModal from "../components/DetailModal";
import EditSaleModal from "../components/EditSaleModal";
import FilterBar from "../components/FilterBar";
import LaporanBep from "../components/LaporanBep";
import LaporanKeuangan from "../components/LaporanKeuangan";
import LaporanPasar from "../components/LaporanPasar";
import LaporanPembeli from "../components/LaporanPembeli";
import LaporanRingkasan from "../components/LaporanRingkasan";
import LaporanStok from "../components/LaporanStok";
import ReturModal from "../components/ReturModal";
import SubTabDropdown from "../components/SubTabDropdown";
import TabTransaksi from "../components/TabTransaksi";
import { useLaporanSubTab } from "../hooks";
import type { LaporanSubTab } from "../subTabs";

type RiwayatBuyer = { id?: string | null; nama?: string | null; no_hp?: string | null };

export default function Laporan({
  mode,
  onOpenPenjualan,
}: {
  location?: string;
  mode?: "penjualan" | "laporan";
  onOpenPenjualan?: () => void;
}) {
  const today = localDateStr();

  const [filter, setFilter] = useState("today");
  const [customDate, setCustomDate] = useState(today);
  const [rangeFrom, setRangeFrom] = useState(today);
  const [rangeTo, setRangeTo] = useState(today);
  const { subTab: storedTab, setSubTab: setStoredTab } = useLaporanSubTab();
  const subTab: LaporanSubTab =
    mode === "penjualan"
      ? "transaksi"
      : mode === "laporan" && storedTab === "transaksi"
        ? "ringkasan"
        : storedTab;
  const setSubTab = (next: LaporanSubTab) => {
    if (next === "transaksi" && onOpenPenjualan) onOpenPenjualan();
    else setStoredTab(next);
  };

  const activeFilter = (() => {
    if (filter === "custom") return customDate;
    if (filter === "range") return `${rangeFrom}:${rangeTo}`;
    return filter;
  })();

  const { sales, returs, loading, reload } = useSalesReport(activeFilter) as {
    sales: LocalSale[];
    returs: LocalSale[];
    loading: boolean;
    reload: () => void;
  };
  const returView = useMemo(() => buildReturView(sales, returs), [sales, returs]);
  const viewOf = returView.viewOf;

  const createRetur = useCreateRetur();
  const deleteSale = useDeleteSale();
  const updateSale = useUpdateSale();

  const [strukSale, setStrukSale] = useState<LocalSale | null>(null);
  const [fotoSale, setFotoSale] = useState<LocalSale | null>(null);
  const [suratJalanSale, setSuratJalanSale] = useState<LocalSale | null>(null);
  const [detailSale, setDetailSale] = useState<LocalSale | null>(null);
  const [returSale, setReturSale] = useState<LocalSale | null>(null);
  const [deleteSaleObj, setDeleteSaleObj] = useState<LocalSale | null>(null);
  const [editSale, setEditSale] = useState<LocalSale | null>(null);
  const [returSaving, setReturSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [riwayatBuyer, setRiwayatBuyer] = useState<RiwayatBuyer | null>(null);

  function showMsg(text: string) {
    toast.success(text);
  }

  function handleBuyerClick(sale: LocalSale) {
    if (!sale.buyer_name) return;
    setRiwayatBuyer(
      sale.pelanggan_id
        ? { id: sale.pelanggan_id, nama: sale.buyer_name, no_hp: sale.buyer_hp }
        : { nama: sale.buyer_name },
    );
  }

  async function handleReturConfirm(items: SaleItem[], total: number) {
    setReturSaving(true);
    try {
      await createRetur({ originalSale: returSale as LocalSale, items, total });
      setReturSale(null);
      showMsg("Retur berhasil — stok dikembalikan.");
      reload();
    } catch (err) {
      toast.error(friendlyError("mencatat retur", err));
    }
    setReturSaving(false);
  }

  async function handleDeleteConfirm() {
    setDeleting(true);
    try {
      await deleteSale(deleteSaleObj as LocalSale);
      setDeleteSaleObj(null);
      showMsg("Transaksi dihapus.");
      reload();
    } catch (err) {
      toast.error(friendlyError("menghapus transaksi", err));
    }
    setDeleting(false);
  }

  async function handleEditSave(updatedSale: LocalSale) {
    try {
      await updateSale(updatedSale);
      setEditSale(null);
      showMsg("Transaksi berhasil diperbarui.");
      reload();
    } catch (err) {
      toast.error(friendlyError("menyimpan perubahan transaksi", err));
    }
  }

  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div className="flex flex-col flex-1 overflow-hidden bg-aurum-bg">
      <div className="flex items-start flex-shrink-0 bg-aurum-surface border-b border-aurum-border px-1.5">
        <div
          data-testid="laporan-filter-col"
          className="flex-1 min-w-0 [&>div]:!border-b-0 [&>div]:!px-1.5 [&>div]:!pt-3 [&>div]:!pb-3"
        >
          <FilterBar
            filter={filter}
            customDate={customDate}
            rangeFrom={rangeFrom}
            rangeTo={rangeTo}
            onFilter={setFilter}
            onDateChange={(date) => {
              setCustomDate(date);
              setFilter("custom");
            }}
            onRangeChange={(from, to) => {
              setRangeFrom(from);
              setRangeTo(to);
              setFilter("range");
            }}
          />
        </div>
        {mode !== "penjualan" && (
          <div
            data-testid="laporan-subtab-col"
            className="flex-1 min-w-0 [&>div]:!border-b-0 [&>div]:!px-1.5 [&>div]:!pt-3 [&>div]:!pb-3"
          >
            <SubTabDropdown subTab={subTab} setSubTab={setSubTab} />
          </div>
        )}
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {loading ? (
          <p className="text-center text-base text-aurum-text-muted py-16 tracking-[0.1em]">
            Memuat laporan...
          </p>
        ) : (
          <>
            {subTab === "ringkasan" && <LaporanRingkasan sales={sales} onNavigate={setSubTab} />}
            {subTab === "transaksi" && (
              <TabTransaksi
                sales={sales}
                onDetail={setDetailSale}
                onBuyerClick={handleBuyerClick}
                viewOf={viewOf}
                onStruk={(s) => setStrukSale(viewOf(s))}
                onRetur={(s) => setReturSale(viewOf(s))}
                onDelete={setDeleteSaleObj}
                onEdit={setEditSale}
                onFotoCantik={(s) => setFotoSale(viewOf(s))}
                onSuratJalan={(s) => setSuratJalanSale(viewOf(s))}
              />
            )}
            {subTab === "keuangan" && <LaporanKeuangan sales={sales} />}
            {subTab === "stok" && <LaporanStok sales={sales} />}
            {subTab === "pembeli" && <LaporanPembeli sales={sales} />}
            {subTab === "pasar" && <LaporanPasar sales={sales} />}
            {subTab === "bep" && <LaporanBep />}
          </>
        )}
      </div>

      {fotoSale && <FotoCantikModal sale={fotoSale} onClose={() => setFotoSale(null)} />}
      {suratJalanSale && (
        <SuratJalanModal sale={suratJalanSale} onClose={() => setSuratJalanSale(null)} />
      )}
      {strukSale && <Struk sale={strukSale} onClose={() => setStrukSale(null)} />}
      {detailSale && (
        <DetailModal
          sale={detailSale}
          onClose={() => setDetailSale(null)}
          onStruk={(s) => setStrukSale(viewOf(s))}
          onRetur={(s) => setReturSale(viewOf(s))}
          onDelete={(s) => setDeleteSaleObj(s)}
          onEdit={(s) => setEditSale(s)}
        />
      )}
      {returSale && (
        <ReturModal
          sale={returSale}
          onClose={() => setReturSale(null)}
          onConfirm={handleReturConfirm}
          saving={returSaving}
        />
      )}
      {deleteSaleObj && (
        <DeleteConfirm
          sale={deleteSaleObj}
          onClose={() => setDeleteSaleObj(null)}
          onConfirm={handleDeleteConfirm}
          deleting={deleting}
        />
      )}
      {editSale && (
        <EditSaleModal sale={editSale} onClose={() => setEditSale(null)} onSave={handleEditSave} />
      )}
      {riwayatBuyer && (
        <PelangganRiwayatModal pelanggan={riwayatBuyer} onClose={() => setRiwayatBuyer(null)} />
      )}
      <BackToTop scrollEl={scrollRef} threshold={150} />
    </div>
  );
}
