import { Modal, NumberField } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useFinanceConfig } from "../../pengaturan/hooks";
import { useSaveKreatif } from "../hooks";
import type { GajiKreatif } from "../schema";
import { calcSavedManual, calcUpahKreatif, onlyMember, resolveManual } from "../utils";
import KaryawanSelect from "./KaryawanSelect";
import ManualSection from "./ManualSection";
import { ModalFooter, wantsNext } from "./ModalFooter";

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

  const [picked, setPicked] = useState(initial?.karyawan_id ?? "");
  const single = onlyMember(karyawanList, "kreatif");
  const karyawanId = picked || (isEdit ? "" : single);
  const [video, setVideo] = useState("");
  const [foto, setFoto] = useState("");
  const [logo, setLogo] = useState("");
  const [manualJumlah, setManualJumlah] = useState("");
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
      compact
      closeOnBack
      footer={
        <ModalFooter
          formId="kreatif-form"
          onCancel={onClose}
          saving={saving}
          withNext={!isEdit && !!onSaveNext && !single}
          total={total}
        />
      }
    >
      <form onSubmit={handleSubmit} id="kreatif-form" className="space-y-4">
        <KaryawanSelect
          value={karyawanId}
          onChange={setPicked}
          list={karyawanList}
          timFilter="kreatif"
        />

        <div className="grid grid-cols-3 md:gap-4 gap-2">
          {fields.map(([label, val, setVal, hint, placeholder]) => (
            <label key={label} className="space-y-1.5">
              <span className={labelCls}>{label}</span>
              <NumberField
                kind="integer"
                min={0}
                value={val}
                onChange={setVal}
                placeholder={placeholder}
                className={inputCls}
              />
              <span className="block font-body text-sm tabular-nums text-aurum-text-muted">
                {hint}
              </span>
            </label>
          ))}
        </div>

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
