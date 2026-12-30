import { EmptyState, ErrorState, Modal, RowList } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { formatHarga } from "@deera/shared/lib/constants";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { Phone } from "lucide-react";
import { useMemo, useState } from "react";
import { useProductPhotos } from "../../../hooks/useProductPhotos";
import type { LocalSale } from "../../../lib/db";
import Struk from "../../../shared/components/Struk";
import { buildReturView } from "../../../shared/lib/returUtils";
import { EditSale, ReturModal, SaleDetail, SaleRow } from "../../daftar-penjualan";
import { FotoCantikModal } from "../../foto-cantik";
import { type ReturPart, useCreateReturs } from "../../penjualan";
import { SuratJalanModal } from "../../surat-jalan";
import { useSalesByBuyerName, useSalesByPelanggan } from "../hooks";
import { fmtDate } from "../utils";

export default function PelangganRiwayatModal({
  pelanggan,
  onClose,
}: {
  pelanggan: { id?: string | null; nama?: string | null; no_hp?: string | null } | null;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const isRegistered = !!pelanggan?.id;
  const byId = useSalesByPelanggan(
    isRegistered ? pelanggan?.id : null,
    isRegistered ? pelanggan?.nama : null,
  );
  const byName = useSalesByBuyerName(!isRegistered ? pelanggan?.nama : null);
  const { sales, loading, error, reload } = isRegistered ? byId : byName;
  const createReturs = useCreateReturs();
  const photoOf = useProductPhotos();
  const returView = useMemo(() => buildReturView(sales), [sales]);
  const viewOf = returView.viewOf;

  // Beside the list another customer can be opened over this one's sale.
  const personKey = pelanggan?.id ?? pelanggan?.nama ?? "";
  const [shownKey, setShownKey] = useState(personKey);
  const [detail, setDetail] = useState<LocalSale | null>(null);
  const [strukSale, setStrukSale] = useState<LocalSale | null>(null);
  const [fotoSale, setFotoSale] = useState<LocalSale | null>(null);
  const [suratJalanSale, setSuratJalanSale] = useState<LocalSale | null>(null);
  const [returSale, setReturSale] = useState<LocalSale | null>(null);
  const [returSaving, setReturSaving] = useState(false);
  const [editSale, setEditSale] = useState<LocalSale | null>(null);

  if (shownKey !== personKey) {
    setShownKey(personKey);
    setDetail(null);
  }

  const totalBelanja = sales.reduce(
    (sum, s) => sum + (s.type === "retur" ? -1 : 1) * (Number(s.total) || 0),
    0,
  );

  async function handleReturConfirm(parts: ReturPart[]) {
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

  function originNote(sale: LocalSale): string | null {
    if (sale.type !== "retur") return null;
    const origin = returView.originOf(sale);
    return origin ? `Retur dari transaksi ${fmtDate(origin.date)}` : null;
  }

  return (
    <>
      <Modal open dock compact title={pelanggan?.nama || "Riwayat Belanja"} onClose={onClose}>
        <div className="space-y-3 font-body">
          <div className="space-y-1">
            {pelanggan?.no_hp && (
              <a
                href={`tel:${pelanggan.no_hp}`}
                className="inline-flex items-center gap-1.5 min-h-11 text-base font-bold text-aurum-accent"
              >
                <Phone size={16} aria-hidden="true" />
                {pelanggan.no_hp}
              </a>
            )}
            {!isRegistered && (
              <p className="text-sm text-aurum-warning">
                Belum terdaftar, riwayat dicocokkan dari nama.
              </p>
            )}
            {!loading && !error && sales.length > 0 && (
              <p className="text-sm text-aurum-text-muted">
                {sales.length} transaksi · total belanja Rp {formatHarga(totalBelanja) || "0"}
              </p>
            )}
          </div>

          {loading ? (
            <p className="text-center text-base text-aurum-text-muted py-10">Memuat riwayat...</p>
          ) : error ? (
            <ErrorState
              message="Riwayat belum bisa dimuat. Pastikan ada internet, lalu coba lagi."
              onRetry={() => reload()}
            />
          ) : sales.length === 0 ? (
            <EmptyState message="Belum ada belanja yang tercatat untuk pelanggan ini." />
          ) : (
            <RowList className="!gap-1.5 !grid-cols-1 [&>article]:bg-aurum-bg">
              {sales.map((sale) => (
                <SaleRow
                  key={sale.id}
                  sale={sale}
                  view={viewOf(sale)}
                  photo={photoOf(sale.items?.[0]?.kode)}
                  byDate
                  note={originNote(sale)}
                  onOpen={setDetail}
                  onStruk={(s) => setStrukSale(returView.strukOf(s))}
                  onRetur={(s) => setReturSale(viewOf(s))}
                />
              ))}
            </RowList>
          )}
        </div>
      </Modal>

      <SaleDetail
        sale={detail}
        view={detail ? viewOf(detail) : undefined}
        onClose={() => setDetail(null)}
        onStruk={(s) => setStrukSale(returView.strukOf(s))}
        onFoto={(s) => setFotoSale(viewOf(s))}
        onSuratJalan={(s) => setSuratJalanSale(viewOf(s))}
        onRetur={(s) => setReturSale(viewOf(s))}
        onEdit={setEditSale}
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
          onConfirm={handleReturConfirm}
          saving={returSaving}
          canCombine
        />
      )}
      {editSale && (
        <EditSale sale={editSale} onClose={() => setEditSale(null)} onChanged={() => reload()} />
      )}
    </>
  );
}
