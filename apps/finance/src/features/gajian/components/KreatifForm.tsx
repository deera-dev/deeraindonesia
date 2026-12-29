import { Modal, NumberField } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useFinanceConfig } from "../../pengaturan/hooks";
import { useSaveKreatif } from "../hooks";
import type { GajiKreatif } from "../schema";
import { calcSavedManual, calcUpahKreatif, resolveManual } from "../utils";
import KaryawanSelect from "./KaryawanSelect";
import ManualTersimpan from "./ManualTersimpan";
import { ModalFooter, wantsNext } from "./ModalFooter";
import TotalBar from "./TotalBar";

interface KreatifFormProps {
  gajianId: string;
  initial?: GajiKreatif | null;
  karyawanList: Karyawan[];
  onSave: () => void;
  onSaveNext?: () => void;
  onClose: () => void;
}

export default function KreatifForm({
  gajianId,
  initial,
  karyawanList,
  onSave,
  onSaveNext,
  onClose,
}: KreatifFormProps) {
  const isEdit = !!initial?.id;
  const { config: cfg } = useFinanceConfig();
  const saveKreatif = useSaveKreatif();

  const [karyawanId, setKaryawanId] = useState(initial?.karyawan_id ?? "");
  const [video, setVideo] = useState("");
  const [foto, setFoto] = useState("");
  const [logo, setLogo] = useState("");
  const [manualJumlah, setManualJumlah] = useState("");
  const [manualCatatan, setManualCatatan] = useState("");
  const [showManual, setShowManual] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  const rVideo = video !== "" ? Number(video) : (initial?.jumlah_video ?? 0);
  const rFoto = foto !== "" ? Number(foto) : (initial?.jumlah_foto ?? 0);
  const rLogo = logo !== "" ? Number(logo) : (initial?.jumlah_logo ?? 0);

  const sistemKreatif = calcUpahKreatif(
    { jumlah_video: rVideo, jumlah_foto: rFoto, jumlah_logo: rLogo },
    cfg,
  );
  const manualTersimpan = calcSavedManual(
    initial,
    calcUpahKreatif(
      {
        jumlah_video: initial?.jumlah_video ?? 0,
        jumlah_foto: initial?.jumlah_foto ?? 0,
        jumlah_logo: initial?.jumlah_logo ?? 0,
      },
      cfg,
    ),
  );
  const manual = resolveManual(manualJumlah, manualTersimpan);
  const manualOpen = showManual ?? manualTersimpan !== 0;
  const total = sistemKreatif + manual;

  const fields: [string, string, (v: string) => void, string, string][] = [
    ["Video", video, setVideo, `×${fmtRp(cfg.tarif_video)}`, String(initial?.jumlah_video ?? 0)],
    ["Foto Seri", foto, setFoto, `×${fmtRp(cfg.tarif_foto)}`, String(initial?.jumlah_foto ?? 0)],
    ["Logo", logo, setLogo, `×${fmtRp(cfg.tarif_logo)}`, String(initial?.jumlah_logo ?? 0)],
  ];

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
        jumlah_video: rVideo,
        jumlah_foto: rFoto,
        jumlah_logo: rLogo,
        total_upah: total,
      };
      await saveKreatif({ payload, editingId: initial?.id });
      toast.success("Entri Kreatif disimpan.");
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
      title={isEdit ? "Edit Kreatif" : "Tambah Kreatif"}
      onClose={onClose}
      size="wide"
      footer={
        <ModalFooter
          formId="kreatif-form"
          onCancel={onClose}
          saving={saving}
          withNext={!isEdit && !!onSaveNext}
        />
      }
    >
      <form onSubmit={handleSubmit} id="kreatif-form" className="space-y-4">
        <div className="space-y-1.5">
          <label className={labelCls}>Karyawan *</label>
          <KaryawanSelect
            value={karyawanId}
            onChange={setKaryawanId}
            list={karyawanList}
            timFilter="kreatif"
          />
        </div>

        <div className="grid grid-cols-3 md:gap-4 gap-2">
          {fields.map(([label, val, setVal, hint, placeholder]) => (
            <div key={label} className="space-y-1.5">
              <label className={labelCls}>{label}</label>
              <NumberField
                kind="integer"
                min={0}
                value={val}
                onChange={setVal}
                placeholder={placeholder}
                className={inputCls}
              />
              <p className="font-body tabular-nums text-[11px] text-aurum-text-muted/70">{hint}</p>
            </div>
          ))}
        </div>

        <div className="border border-aurum-border">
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
              <NumberField
                kind="money"
                allowNegative
                value={manualJumlah}
                onChange={setManualJumlah}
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

        <TotalBar label="Total Upah" value={total} />
      </form>
    </Modal>
  );
}
