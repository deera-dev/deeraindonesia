import { Modal, NumberField } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useFinanceConfig } from "../../pengaturan/hooks";
import { useSavePotong } from "../hooks";
import type { GajiPotong } from "../schema";
import { calcSavedManual, calcUpahPotong, onlyMember, resolveManual } from "../utils";
import KaryawanSelect from "./KaryawanSelect";
import ManualSection from "./ManualSection";
import { ModalFooter, wantsNext } from "./ModalFooter";
import UpahChips from "./UpahChips";

interface PotongFormProps {
  gajianId: string;
  initial?: GajiPotong | null;
  karyawanList: Karyawan[];
  onSave: () => void;
  onSaveNext?: () => void;
  onClose: () => void;
}

export default function PotongForm({
  gajianId,
  initial,
  karyawanList,
  onSave,
  onSaveNext,
  onClose,
}: PotongFormProps) {
  const isEdit = !!initial?.id;
  const { config: cfg } = useFinanceConfig();
  const savePotong = useSavePotong();

  const [picked, setPicked] = useState(initial?.karyawan_id ?? "");
  const single = onlyMember(karyawanList, "potong");
  const karyawanId = picked || (isEdit ? "" : single);
  const [pola, setPola] = useState("");
  const [sampel, setSampel] = useState("");
  const [qty, setQty] = useState("");
  const [tarif, setTarif] = useState<number>(initial?.tarif_potongan ?? 4000);
  const [manualJumlah, setManualJumlah] = useState("");
  const [showManual, setShowManual] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  const rPola = pola !== "" ? Number(pola) : (initial?.jumlah_pola ?? 0);
  const rSampel = sampel !== "" ? Number(sampel) : (initial?.jumlah_sampel ?? 0);
  const rQty = qty !== "" ? Number(qty) : (initial?.qty_potongan ?? 0);

  const sistemUpah = calcUpahPotong(
    { jumlah_pola: rPola, jumlah_sampel: rSampel, qty_potongan: rQty, tarif_potongan: tarif },
    cfg,
  );
  const manualTersimpan = calcSavedManual(
    initial,
    calcUpahPotong(
      {
        jumlah_pola: initial?.jumlah_pola ?? 0,
        jumlah_sampel: initial?.jumlah_sampel ?? 0,
        qty_potongan: initial?.qty_potongan ?? 0,
        tarif_potongan: initial?.tarif_potongan ?? 0,
      },
      cfg,
    ),
  );
  const manual = resolveManual(manualJumlah, manualTersimpan);
  const manualOpen = showManual ?? manualTersimpan !== 0;
  const total = sistemUpah + manual;

  const fields = [
    ["Pola", pola, setPola, initial?.jumlah_pola, cfg.tarif_pola],
    ["Sampel", sampel, setSampel, initial?.jumlah_sampel, cfg.tarif_sampel],
    ["Potongan", qty, setQty, initial?.qty_potongan, tarif],
  ] as const;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next = wantsNext(e);
    if (!karyawanId) {
      toast.error("Pilih karyawan.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        gajian_id: gajianId,
        karyawan_id: karyawanId,
        jumlah_pola: rPola,
        jumlah_sampel: rSampel,
        qty_potongan: rQty,
        tarif_potongan: tarif,
        total_upah: total,
      };
      await savePotong({ payload, editingId: initial?.id });
      toast.success("Entri Potong disimpan.");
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
      title={isEdit ? "Edit Potong" : "Tambah Potong"}
      onClose={onClose}
      size="wide"
      compact
      closeOnBack
      footer={
        <ModalFooter
          formId="potong-form"
          onCancel={onClose}
          saving={saving}
          withNext={!isEdit && !!onSaveNext && !single}
          total={total}
        />
      }
    >
      <form onSubmit={handleSubmit} id="potong-form" className="space-y-5">
        <KaryawanSelect
          value={karyawanId}
          onChange={setPicked}
          list={karyawanList}
          timFilter="potong"
        />

        <div className="grid grid-cols-3 gap-2">
          {fields.map(([label, value, setValue, saved, rate]) => (
            <label key={label} className="space-y-1.5">
              <span className={labelCls}>{label}</span>
              <NumberField
                kind="integer"
                min={0}
                value={value}
                onChange={setValue}
                placeholder={String(saved ?? 0)}
                className={inputCls}
              />
              <span className="block font-body text-sm tabular-nums text-aurum-text-muted">
                x {fmtRp(rate)}
              </span>
            </label>
          ))}
        </div>

        <UpahChips
          label="Upah potong per pcs"
          value={tarif}
          marks={[4000, 4500, 5000, 5500, 6000]}
          min={4000}
          max={6000}
          onChange={(v) => setTarif(v)}
        />

        <ManualSection
          open={manualOpen}
          onToggle={() => setShowManual(!manualOpen)}
          value={manualJumlah}
          onChange={setManualJumlah}
          saved={manualTersimpan}
        />
      </form>
    </Modal>
  );
}
