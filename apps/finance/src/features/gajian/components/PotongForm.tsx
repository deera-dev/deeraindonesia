import { Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useFinanceConfig } from "../../pengaturan/hooks";
import { useSavePotong } from "../hooks";
import type { GajiPotong } from "../schema";
import { calcSavedManual, calcUpahPotong, resolveManual } from "../utils";
import KaryawanSelect from "./KaryawanSelect";
import ManualTersimpan from "./ManualTersimpan";
import { ModalFooter, wantsNext } from "./ModalFooter";
import RangeSlider from "./RangeSlider";
import TotalBar from "./TotalBar";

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

  const [karyawanId, setKaryawanId] = useState(initial?.karyawan_id ?? "");
  const [pola, setPola] = useState("");
  const [sampel, setSampel] = useState("");
  const [qty, setQty] = useState("");
  const [tarif, setTarif] = useState<number>(initial?.tarif_potongan ?? 4000);
  const [manualJumlah, setManualJumlah] = useState("");
  const [manualCatatan, setManualCatatan] = useState("");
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
      footer={
        <ModalFooter
          formId="potong-form"
          onCancel={onClose}
          saving={saving}
          withNext={!isEdit && !!onSaveNext}
        />
      }
    >
      <form
        onSubmit={handleSubmit}
        id="potong-form"
        className="space-y-4 md:grid md:grid-cols-2 md:gap-x-6 md:gap-y-4 md:space-y-0 md:items-start"
      >
        <div className="space-y-1.5 md:col-span-2">
          <label className={labelCls}>Karyawan *</label>
          <KaryawanSelect
            value={karyawanId}
            onChange={setKaryawanId}
            list={karyawanList}
            timFilter="potong"
          />
        </div>

        <div className="grid grid-cols-3 gap-2 md:col-span-2">
          <div className="space-y-1.5">
            <label className={labelCls}>Pola</label>
            <input
              type="number"
              min="0"
              value={pola}
              onChange={(e) => setPola(e.target.value)}
              placeholder={String(initial?.jumlah_pola ?? 0)}
              className={inputCls}
            />
            <p className="font-body tabular-nums text-[11px] text-aurum-text-muted/70">
              ×{fmtRp(cfg.tarif_pola)}
            </p>
          </div>
          <div className="space-y-1.5">
            <label className={labelCls}>Sampel</label>
            <input
              type="number"
              min="0"
              value={sampel}
              onChange={(e) => setSampel(e.target.value)}
              placeholder={String(initial?.jumlah_sampel ?? 0)}
              className={inputCls}
            />
            <p className="font-body tabular-nums text-[11px] text-aurum-text-muted/70">
              ×{fmtRp(cfg.tarif_sampel)}
            </p>
          </div>
          <div className="space-y-1.5">
            <label className={labelCls}>Potongan</label>
            <input
              type="number"
              min="0"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              placeholder={String(initial?.qty_potongan ?? 0)}
              className={inputCls}
            />
            <p className="font-body tabular-nums text-[11px] text-aurum-text-muted/70">
              ×{fmtRp(tarif)}
            </p>
          </div>
        </div>

        <div className="md:col-span-2">
          <RangeSlider
            label="Tarif per Pcs Potongan"
            value={tarif}
            min={4000}
            max={6000}
            step={100}
            marks={[4000, 4500, 5000, 5500, 6000]}
            onChange={setTarif}
          />
        </div>

        <div className="border border-aurum-border md:col-span-2">
          <button
            type="button"
            onClick={() => setShowManual(!manualOpen)}
            className="w-full flex items-center justify-between px-3 py-2.5 font-body text-xs text-aurum-text-muted"
          >
            Tambahan Manual
            <span>{manualOpen ? "−" : "+"}</span>
          </button>
          {manualOpen && (
            <div className="px-3 pb-3 space-y-2">
              <input
                type="number"
                value={manualJumlah}
                onChange={(e) => setManualJumlah(e.target.value)}
                placeholder={
                  manualTersimpan !== 0 ? `↩ ${manualTersimpan}` : "Jumlah tambahan (Rp)"
                }
                className={inputCls}
              />
              <ManualTersimpan jumlah={manualTersimpan} />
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
