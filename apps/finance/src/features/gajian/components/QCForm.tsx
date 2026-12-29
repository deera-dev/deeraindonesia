import { Fold, Modal, NumberField } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useEffect, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useFinanceConfig } from "../../pengaturan/hooks";
import { useCmt, useFinishing, useProdukList, useSaveQC } from "../hooks";
import type { GajiQC } from "../schema";
import {
  calcSavedManual,
  onlyMember,
  resolveManual,
  sumCmtJumlahTerima,
  sumFinishingItemsJumlah,
} from "../utils";
import KaryawanSelect from "./KaryawanSelect";
import KodeField from "./KodeField";
import ManualSection from "./ManualSection";
import { ModalFooter, wantsNext } from "./ModalFooter";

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
  const [picked, setPicked] = useState(initial?.karyawan_id ?? "");
  const single = onlyMember(karyawanList, "qc");
  const karyawanId = picked || (isEdit ? "" : single);
  const [jumlahPcs, setJumlahPcs] = useState("");
  const [jumlahPcsTouched, setJumlahPcsTouched] = useState(false);
  const [catatan, setCatatan] = useState("");
  const [manualJumlah, setManualJumlah] = useState("");
  const [showManual, setShowManual] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEdit || jumlahPcsTouched) return;
    if (totalFinishingPcs > 0) setJumlahPcs(String(totalFinishingPcs));
  }, [isEdit, jumlahPcsTouched, totalFinishingPcs]);

  const rPcs = jumlahPcs !== "" ? Number(jumlahPcs) : (initial?.jumlah_pcs ?? 0);
  const sistemQC = rPcs * cfg.tarif_qc;
  const manualTersimpan = calcSavedManual(
    initial,
    (Number(initial?.jumlah_pcs) || 0) * cfg.tarif_qc,
  );
  const manual = resolveManual(manualJumlah, manualTersimpan);
  const manualOpen = showManual ?? manualTersimpan !== 0;
  const total = sistemQC + manual;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next = wantsNext(e);
    if (!karyawanId) {
      toast.error("Pilih karyawan.");
      return;
    }
    if (
      kodeProduk !== (initial?.kode_produk ?? "") &&
      kodeProduk &&
      !produkList.some((p) => p.kode === kodeProduk)
    ) {
      toast.error(`Kode ${kodeProduk} tidak ada. Pilih dari daftar atau kosongkan.`);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        gajian_id: gajianId,
        karyawan_id: karyawanId,
        kode_produk: kodeProduk || null,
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
      compact
      closeOnBack
      footer={
        <ModalFooter
          formId="qc-form"
          onCancel={onClose}
          saving={saving}
          withNext={!isEdit && !!onSaveNext && !single}
          total={total}
        />
      }
    >
      <form onSubmit={handleSubmit} id="qc-form" className="space-y-5">
        <KaryawanSelect
          value={karyawanId}
          onChange={setPicked}
          list={karyawanList}
          timFilter="qc"
        />

        <div className="space-y-1.5">
          <label htmlFor="qc-jumlah-pcs-input" className={labelCls}>
            Jumlah QC (pcs)
          </label>
          <NumberField
            id="qc-jumlah-pcs-input"
            kind="integer"
            min={0}
            value={jumlahPcs}
            onChange={(v) => {
              setJumlahPcsTouched(true);
              setJumlahPcs(v);
            }}
            placeholder={String(initial?.jumlah_pcs ?? 0)}
            className={inputCls}
          />
          <div className="font-body text-sm font-semibold tabular-nums text-aurum-text-muted">
            {rPcs > 0 && (
              <p>
                {rPcs} x {fmtRp(cfg.tarif_qc)} = {fmtRp(sistemQC)}
              </p>
            )}
            {!isEdit && totalFinishingPcs > 0 && <p>Dari Finishing: {totalFinishingPcs} pcs</p>}
            {totalCmtPcs > 0 && <p>Setoran CMT: {totalCmtPcs} pcs, belum dihitung di sini</p>}
          </div>
        </div>

        <ManualSection
          open={manualOpen}
          onToggle={() => setShowManual(!manualOpen)}
          value={manualJumlah}
          onChange={setManualJumlah}
          saved={manualTersimpan}
        />
        <Fold
          title="Kode dan catatan"
          summary={kodeProduk || catatan || initial?.catatan || "Boleh kosong"}
        >
          <div className="space-y-4">
            <KodeField value={kodeProduk} produkList={produkList} onChange={setKodeProduk} />
            <label className="block space-y-1.5">
              <span className={labelCls}>Catatan</span>
              <input
                type="text"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder={initial?.catatan || "Boleh kosong"}
                className={inputCls}
              />
            </label>
          </div>
        </Fold>
      </form>
    </Modal>
  );
}
