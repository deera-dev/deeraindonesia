import { ConfirmDialog } from "@deera/shared/components/aurum";
import { highlightRecord, useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useMemo, useState } from "react";
import {
  useBatalKirimCmtJahit,
  useCmtJahitKirim,
  useCmtKasbon,
  useCmtVendors,
  useGajiCmtFinalizedIds,
} from "../hooks";
import type { KirimGroup, TandaiDibayarTarget } from "../schema";
import {
  calcKasbonOutstandingByVendor,
  findCmtVendor,
  groupKirimByNo,
  isKirimDibayar,
  splitGroupsByStatus,
} from "../utils";
import CmtJahitCard from "./CmtJahitCard";
import EditKirimModal from "./EditKirimModal";
import InvoiceCmtModal from "./InvoiceCmtModal";
import KasbonVendorSection from "./KasbonVendorSection";
import KirimForm from "./KirimForm";
import SetorModal from "./SetorModal";
import SuratJalanCmtModal from "./SuratJalanCmtModal";
import TandaiDibayarModal from "./TandaiDibayarModal";

export default function CmtJahitTab() {
  const { rows, loading } = useCmtJahitKirim();
  const { rows: kasbonRows } = useCmtKasbon();
  const finalizedGajiCmtIds = useGajiCmtFinalizedIds();
  const { vendors } = useCmtVendors();
  const batalKirim = useBatalKirimCmtJahit();
  const [showForm, setShowForm] = useState(false);
  const [setorTarget, setSetorTarget] = useState<KirimGroup | null>(null);
  const [suratJalanTarget, setSuratJalanTarget] = useState<KirimGroup | null>(null);
  const [invoiceTarget, setInvoiceTarget] = useState<KirimGroup | null>(null);
  const [editTarget, setEditTarget] = useState<KirimGroup | null>(null);
  const [dibayarTarget, setDibayarTarget] = useState<TandaiDibayarTarget | null>(null);
  const [showRiwayat, setShowRiwayat] = useState(false);

  const groups = useMemo(() => groupKirimByNo(rows), [rows]);
  const kasbonOutstandingByVendor = useMemo(
    () => calcKasbonOutstandingByVendor(kasbonRows),
    [kasbonRows],
  );
  const { aktif, riwayat } = useMemo(() => splitGroupsByStatus(groups), [groups]);

  const [batalTarget, setBatalTarget] = useState<KirimGroup | null>(null);
  const [membatalkan, setMembatalkan] = useState(false);

  useSearchTarget("/produksi/vendor#jahit", ({ open, create }) => {
    if (create) setShowForm(true);
    if (!open) return;
    setShowRiwayat(true);
    highlightRecord(open);
  });

  async function handleBatal() {
    if (!batalTarget) return;
    setMembatalkan(true);
    try {
      await batalKirim({
        kirimNo: batalTarget.kirimNo,
        ids: batalTarget.rows.filter((r) => r.status !== "selesai").map((r) => r.id),
      });
      toast.success("Pengiriman dibatalkan.");
      setBatalTarget(null);
    } catch (err) {
      toast.error(friendlyError("membatalkan pengiriman", err));
    } finally {
      setMembatalkan(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setShowForm(true)}
        className="w-full mb-4 py-3 text-sm font-body text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition"
      >
        + Kirim Potongan ke CMT
      </button>

      <KasbonVendorSection />

      {loading ? (
        <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
      ) : groups.length === 0 ? (
        <p className="text-sm text-aurum-text-muted text-center py-8">
          Belum ada pengiriman ke CMT.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {aktif.length === 0 ? (
              <p className="text-sm text-aurum-text-muted text-center py-4">
                Tidak ada pengiriman aktif.
              </p>
            ) : (
              aktif.map((g) => (
                <CmtJahitCard
                  key={g.kirimNo}
                  group={g}
                  onSetor={setSetorTarget}
                  onBatal={setBatalTarget}
                  onSuratJalan={setSuratJalanTarget}
                  onInvoice={setInvoiceTarget}
                  onEdit={setEditTarget}
                  lokasiVendor={findCmtVendor(vendors, g.namaVendor)?.lokasi ?? null}
                  onTandaiDibayar={setDibayarTarget}
                  kasbonOutstanding={kasbonOutstandingByVendor[g.namaVendor] ?? 0}
                  dibayar={isKirimDibayar(g, finalizedGajiCmtIds)}
                />
              ))
            )}
          </div>

          {riwayat.length > 0 && (
            <div className="border-t border-aurum-border pt-3">
              <button
                type="button"
                onClick={() => setShowRiwayat((v) => !v)}
                className="w-full flex items-center justify-between mb-3"
              >
                <span className="text-xs text-aurum-text-muted font-semibold">
                  Riwayat (Selesai & Dibatalkan) · {riwayat.length}
                </span>
                <span
                  aria-hidden="true"
                  className={`text-aurum-text-muted text-[10px] transition-transform ${showRiwayat ? "rotate-180" : ""}`}
                >
                  ▾
                </span>
              </button>
              {showRiwayat && (
                <div className="space-y-3">
                  {riwayat.map((g) => (
                    <CmtJahitCard
                      key={g.kirimNo}
                      group={g}
                      onSetor={setSetorTarget}
                      onBatal={setBatalTarget}
                      onSuratJalan={setSuratJalanTarget}
                      onInvoice={setInvoiceTarget}
                      onEdit={setEditTarget}
                      lokasiVendor={findCmtVendor(vendors, g.namaVendor)?.lokasi ?? null}
                      onTandaiDibayar={setDibayarTarget}
                      kasbonOutstanding={kasbonOutstandingByVendor[g.namaVendor] ?? 0}
                      dibayar={isKirimDibayar(g, finalizedGajiCmtIds)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showForm && <KirimForm onClose={() => setShowForm(false)} />}
      {setorTarget && <SetorModal group={setorTarget} onClose={() => setSetorTarget(null)} />}
      {suratJalanTarget && (
        <SuratJalanCmtModal group={suratJalanTarget} onClose={() => setSuratJalanTarget(null)} />
      )}
      {editTarget && <EditKirimModal group={editTarget} onClose={() => setEditTarget(null)} />}
      {invoiceTarget && (
        <InvoiceCmtModal
          group={invoiceTarget}
          kasbonRows={kasbonRows}
          dibayar={isKirimDibayar(invoiceTarget, finalizedGajiCmtIds)}
          onClose={() => setInvoiceTarget(null)}
        />
      )}
      {dibayarTarget && (
        <TandaiDibayarModal
          group={dibayarTarget.group}
          totalModal={dibayarTarget.totalModal}
          kasbonDipakai={dibayarTarget.kasbonDipakai}
          totalBersih={dibayarTarget.totalBersih}
          onClose={() => setDibayarTarget(null)}
        />
      )}
      <ConfirmDialog
        open={batalTarget !== null}
        title="Batalkan pengiriman?"
        message={
          batalTarget
            ? `Pengiriman ${batalTarget.kirimNo} ke ${batalTarget.namaVendor} akan dibatalkan.`
            : ""
        }
        confirmLabel="Ya, Batalkan"
        cancelLabel="Kembali"
        danger
        loading={membatalkan}
        onConfirm={handleBatal}
        onCancel={() => setBatalTarget(null)}
      />
    </div>
  );
}
