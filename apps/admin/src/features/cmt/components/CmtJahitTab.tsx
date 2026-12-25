import { toast } from "@deera/shared/features/toast/hooks";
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

  async function handleBatal(group: KirimGroup) {
    if (!confirm(`Batalkan pengiriman ${group.kirimNo} ke ${group.namaVendor}?`)) return;
    try {
      await batalKirim({
        kirimNo: group.kirimNo,
        ids: group.rows.filter((r) => r.status !== "selesai").map((r) => r.id),
      });
      toast.success("Pengiriman dibatalkan.");
    } catch (err) {
      toast.error("Gagal: " + (err as Error).message);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setShowForm(true)}
        className="w-full mb-4 py-3 text-sm font-editorial tracking-[0.15em] uppercase text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition"
      >
        + Kirim Potongan ke CMT
      </button>

      <KasbonVendorSection />

      {loading ? (
        <p className="text-sm text-skin-text3 text-center py-8">Memuat...</p>
      ) : groups.length === 0 ? (
        <p className="text-sm text-skin-text3 text-center py-8">Belum ada pengiriman ke CMT.</p>
      ) : (
        <div className="space-y-4">
          <div className="space-y-3">
            {aktif.length === 0 ? (
              <p className="text-sm text-skin-text3 text-center py-4">
                Tidak ada pengiriman aktif.
              </p>
            ) : (
              aktif.map((g) => (
                <CmtJahitCard
                  key={g.kirimNo}
                  group={g}
                  onSetor={setSetorTarget}
                  onBatal={handleBatal}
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
            <div className="border-t border-skin-bdr-lt pt-3">
              <button
                type="button"
                onClick={() => setShowRiwayat((v) => !v)}
                className="w-full flex items-center justify-between mb-3"
              >
                <span className="text-xs text-skin-text3 uppercase tracking-[0.12em] font-semibold">
                  Riwayat (Selesai & Dibatalkan) · {riwayat.length}
                </span>
                <span
                  aria-hidden="true"
                  className={`text-skin-text3 text-[10px] transition-transform ${showRiwayat ? "rotate-180" : ""}`}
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
                      onBatal={handleBatal}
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
    </div>
  );
}
