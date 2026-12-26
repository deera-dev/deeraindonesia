import { Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useEffect, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useFinanceConfig } from "../../pengaturan/hooks";
import { useCmt, useFinishing, useProdukList, useSaveQC } from "../hooks";
import type { GajiQC } from "../schema";
import { sumCmtJumlahTerima, sumFinishingItemsJumlah } from "../utils";
import { ModalFooter, wantsNext } from "./ModalFooter";
import TotalBar from "./TotalBar";

interface QCFormProps {
  gajianId: string;
  initial?: GajiQC | null;
  karyawanList: Karyawan[];
  onSave: () => void;
  onSaveNext?: () => void;
  onClose: () => void;
}

export default function QCForm({
  gajianId,
  initial,
  karyawanList,
  onSave,
  onSaveNext,
  onClose,
}: QCFormProps) {
  const isEdit = !!initial?.id;
  const { config: cfg } = useFinanceConfig();
  const { produkList } = useProdukList();
  const saveQC = useSaveQC();
  const { record: finishingRecord } = useFinishing(gajianId);
  const totalFinishingPcs = sumFinishingItemsJumlah(finishingRecord?.items ?? []);
  const { rows: cmtRows } = useCmt(gajianId);
  const totalCmtPcs = sumCmtJumlahTerima(cmtRows);

  const [kodeProduk, setKodeProduk] = useState(initial?.kode_produk ?? "");
  const [karyawanId, setKaryawanId] = useState(initial?.karyawan_id ?? "");
  const [jumlahPcs, setJumlahPcs] = useState("");
  const [jumlahPcsTouched, setJumlahPcsTouched] = useState(false);
  const [catatan, setCatatan] = useState("");
  const [manualJumlah, setManualJumlah] = useState("");
  const [manualCatatan, setManualCatatan] = useState("");
  const [showManual, setShowManual] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEdit || jumlahPcsTouched) return;
    if (totalFinishingPcs > 0) setJumlahPcs(String(totalFinishingPcs));
  }, [isEdit, jumlahPcsTouched, totalFinishingPcs]);

  const qcKaryawan = karyawanList.filter((k) => k.tim === "qc");

  const rPcs = jumlahPcs !== "" ? Number(jumlahPcs) : (initial?.jumlah_pcs ?? 0);
  const sistemQC = rPcs * cfg.tarif_qc;
  const total = sistemQC + (Number(manualJumlah) || 0);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next = wantsNext(e);
    if (!karyawanId) {
      toast.error("Pilih karyawan.");
      return;
    }
    setSaving(true);
    try {
      const produk = produkList.find((p) => p.kode === kodeProduk);
      const payload = {
        gajian_id: gajianId,
        karyawan_id: karyawanId,
        kode_produk: kodeProduk || null,
        nama_produk: produk?.nama || initial?.nama_produk || null,
        jumlah_pcs: rPcs,
        total_upah: total,
        catatan: catatan.trim() || initial?.catatan || null,
      };
      await saveQC({ payload, editingId: initial?.id });
      toast.success("Entri QC disimpan.");
      if (next && onSaveNext) onSaveNext();
      else onSave();
    } catch (err) {
      toast.error(errorText("Data gaji belum tersimpan.", err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={isEdit ? "Edit QC" : "Tambah QC"}
      onClose={onClose}
      size="wide"
      footer={
        <ModalFooter
          formId="qc-form"
          onCancel={onClose}
          saving={saving}
          withNext={!isEdit && !!onSaveNext}
        />
      }
    >
      <form
        onSubmit={handleSubmit}
        id="qc-form"
        className="space-y-4 md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-4 md:space-y-0 md:items-start"
      >
        <div className="space-y-1.5">
          <label className={labelCls}>Produk</label>
          <select
            value={kodeProduk}
            onChange={(e) => setKodeProduk(e.target.value)}
            className={inputCls}
          >
            <option value="">
              {initial?.kode_produk || initial?.nama_produk
                ? `↩ ${initial?.kode_produk ?? initial?.nama_produk}`
                : "— Pilih produk —"}
            </option>
            {produkList.map((p) => (
              <option key={p.kode} value={p.kode}>
                {p.kode} — {p.nama}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className={labelCls}>Karyawan *</label>
          <select
            value={karyawanId}
            onChange={(e) => setKaryawanId(e.target.value)}
            className={inputCls}
            required
          >
            <option value="">Pilih karyawan...</option>
            {qcKaryawan.length === 0 ? (
              <option disabled>Belum ada karyawan Tim QC</option>
            ) : (
              qcKaryawan.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="qc-jumlah-pcs-input" className={labelCls}>
            Jumlah QC (pcs)
          </label>
          <input
            id="qc-jumlah-pcs-input"
            type="number"
            min="0"
            value={jumlahPcs}
            onChange={(e) => {
              setJumlahPcsTouched(true);
              setJumlahPcs(e.target.value);
            }}
            placeholder={String(initial?.jumlah_pcs ?? 0)}
            className={inputCls}
          />
          {!isEdit && totalFinishingPcs > 0 && (
            <p className="text-[11px] text-aurum-text-muted/70 font-body">
              Otomatis dari total Finishing periode ini:{" "}
              <span className="font-body tabular-nums text-aurum-text-muted">
                {totalFinishingPcs} pcs
              </span>{" "}
              — bisa diedit.
            </p>
          )}
          {totalCmtPcs > 0 && (
            <p className="text-[11px] text-aurum-text-muted/70 font-body">
              Setoran CMT periode ini:{" "}
              <span className="font-body tabular-nums text-aurum-text-muted">
                {totalCmtPcs} pcs
              </span>
              . Tidak otomatis masuk, tambahkan sendiri yang sudah di-QC.
            </p>
          )}
          {rPcs > 0 && (
            <p className="font-body tabular-nums text-[11px] text-aurum-text-muted/70">
              = {fmtRp(sistemQC)} ({rPcs} × {fmtRp(cfg.tarif_qc)})
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className={labelCls}>Catatan</label>
          <input
            type="text"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder={initial?.catatan || "Opsional"}
            className={inputCls}
          />
        </div>

        <div className="border border-aurum-border md:col-span-2">
          <button
            type="button"
            onClick={() => setShowManual((v) => !v)}
            className="w-full flex items-center justify-between px-3 py-2.5 font-body text-xs tracking-[0.12em] uppercase text-aurum-text-muted"
          >
            Tambahan Manual
            <span>{showManual ? "−" : "+"}</span>
          </button>
          {showManual && (
            <div className="px-3 pb-3 space-y-2">
              <input
                type="number"
                value={manualJumlah}
                onChange={(e) => setManualJumlah(e.target.value)}
                placeholder="Jumlah tambahan (Rp)"
                className={inputCls}
              />
              <input
                type="text"
                value={manualCatatan}
                onChange={(e) => setManualCatatan(e.target.value)}
                placeholder="Catatan (opsional)"
                className={inputCls}
              />
            </div>
          )}
        </div>

        <div className="md:col-span-2">
          <TotalBar label="Total Upah" value={total} />
        </div>
      </form>
    </Modal>
  );
}
