import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  type Period,
  PeriodPicker,
  periodRange,
  Tabs,
} from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { highlightRecord, useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { formatHarga } from "@deera/shared/lib/constants";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useEffect, useMemo, useRef, useState } from "react";
import type { LocalSale } from "../../../lib/db";
import Struk from "../../../shared/components/Struk";
import { buildReturView } from "../../../shared/lib/returUtils";
import type { SaleItem } from "../../../shared/types";
import { FotoCantikModal } from "../../foto-cantik";
import { KeepList } from "../../keep";
import { PelangganRiwayatModal } from "../../pelanggan";
import { useCreateRetur, useDeleteSale, useSalesReport, useUpdateSale } from "../../penjualan";
import { SuratJalanModal } from "../../surat-jalan";
import { salesSummary } from "../utils";
import EditSaleModal from "./EditSaleModal";
import ReturModal from "./ReturModal";
import SaleDetail from "./SaleDetail";
import SaleRow from "./SaleRow";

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
  const summary = salesSummary(sales);

  const createRetur = useCreateRetur();
  const deleteSale = useDeleteSale();
  const updateSale = useUpdateSale();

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
  const scrollRef = useRef<HTMLDivElement>(null);
  const [wantedSale, setWantedSale] = useState<string | null>(null);

  useSearchTarget("/penjualan", ({ tab: nextTab, date, open }) => {
    if (nextTab === "keep") {
      setTab("keep");
      if (open) highlightRecord(open);
    } else if (date && open) {
      setTab("transaksi");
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

  async function handleRetur(items: SaleItem[], total: number) {
    setReturSaving(true);
    try {
      await createRetur({ originalSale: returSale as LocalSale, items, total });
      setReturSale(null);
      setDetail(null);
      toast.success("Retur dicatat, stok sudah kembali.");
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

  async function handleEdit(updated: LocalSale) {
    try {
      await updateSale(updated);
      setEditSale(null);
      toast.success("Perubahan transaksi disimpan.");
      reload();
    } catch (err) {
      toast.error(friendlyError("menyimpan perubahan transaksi", err));
    }
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden bg-aurum-bg">
      <PageHeader title="Penjualan" />
      <Tabs
        tabs={[
          { value: "transaksi", label: "Transaksi" },
          { value: "keep", label: "Keep" },
        ]}
        value={tab}
        onChange={setTab}
        label="Jenis penjualan"
      />

      {tab === "keep" ? (
        <KeepList onPaid={reload} />
      ) : (
        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          <div className="px-4 py-3 space-y-3 border-b border-aurum-border bg-aurum-surface">
            <PeriodPicker value={period} onChange={setPeriod} />
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-xs text-aurum-text-muted">Transaksi</p>
                <p className="text-xl font-semibold text-aurum-text">{summary.count}</p>
              </div>
              <div>
                <p className="text-xs text-aurum-text-muted">Barang</p>
                <p className="text-xl font-semibold text-aurum-text">{summary.pcs} pcs</p>
              </div>
              <div>
                <p className="text-xs text-aurum-text-muted">Omset</p>
                <p className="text-xl font-semibold text-aurum-text">
                  Rp {formatHarga(summary.omset) || "0"}
                </p>
              </div>
            </div>
            {summary.pending > 0 && (
              <p className="text-sm text-aurum-warning">
                {summary.pending} transaksi belum terkirim, terkirim otomatis saat ada internet.
              </p>
            )}
          </div>

          <div className="p-4 space-y-2">
            {loading ? (
              <p className="text-center text-base text-aurum-text-muted py-16">Memuat...</p>
            ) : sales.length === 0 ? (
              <EmptyState message="Belum ada transaksi di periode ini." />
            ) : (
              sales.map((sale) => (
                <SaleRow
                  key={sale.id}
                  sale={sale}
                  view={viewOf(sale)}
                  onOpen={setDetail}
                  onStruk={(s) => setStrukSale(viewOf(s))}
                  onRetur={(s) => setReturSale(viewOf(s))}
                />
              ))
            )}
          </div>
          <BackToTop scrollEl={scrollRef} threshold={150} />
        </div>
      )}

      <SaleDetail
        sale={detail}
        view={detail ? viewOf(detail) : undefined}
        onClose={() => setDetail(null)}
        onStruk={(s) => setStrukSale(viewOf(s))}
        onFoto={(s) => setFotoSale(viewOf(s))}
        onSuratJalan={(s) => setSuratJalanSale(viewOf(s))}
        onRetur={(s) => setReturSale(viewOf(s))}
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
        />
      )}
      {editSale && (
        <EditSaleModal sale={editSale} onClose={() => setEditSale(null)} onSave={handleEdit} />
      )}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Hapus transaksi?"
        message="Stok dikembalikan dan transaksi dihapus permanen. Ini tidak bisa dibatalkan."
        confirmLabel="Ya, Hapus"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
      {buyer && <PelangganRiwayatModal pelanggan={buyer} onClose={() => setBuyer(null)} />}
    </div>
  );
}
