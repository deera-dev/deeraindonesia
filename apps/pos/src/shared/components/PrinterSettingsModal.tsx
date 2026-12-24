import { Button, Modal } from "@deera/shared/components/aurum";
import { useState } from "react";
import { LABEL_TYPES, type PrintAlgorithm, paperWidthsFor } from "../hooks/useTsplPrinter";
import {
  IMG_ALGOS,
  PROTOCOL_LABELS,
  type PrinterSettings,
  readPrinterSettings,
  savePrinterSettings,
  withProtocol,
} from "../lib/printerSettings";

function Choice({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: [string, string][];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-semibold text-aurum-text">{label}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {options.map(([key, text]) => (
          <button
            key={key}
            type="button"
            aria-pressed={value === key}
            onClick={() => onChange(key)}
            className={`min-h-[44px] px-4 rounded-full border text-sm font-semibold transition ${
              value === key
                ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
                : "bg-aurum-surface border-aurum-border text-aurum-text hover:border-aurum-accent"
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function PrinterSettingsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: (saved?: PrinterSettings) => void;
}) {
  const [draft, setDraft] = useState<PrinterSettings>(readPrinterSettings);
  const widths = Object.entries(paperWidthsFor(draft.protocol)).map(
    ([k, v]) => [k, v?.label ?? k] as [string, string],
  );

  function save() {
    savePrinterSettings(draft);
    onClose(draft);
  }

  return (
    <Modal
      open={open}
      title="Pengaturan Printer"
      onClose={() => onClose()}
      footer={
        <>
          <Button variant="outline" onClick={() => onClose()}>
            Batal
          </Button>
          <Button onClick={save}>Simpan Pengaturan</Button>
        </>
      }
    >
      <div className="space-y-5 font-body">
        <Choice
          label="Jenis printer"
          options={Object.entries(PROTOCOL_LABELS)}
          value={draft.protocol}
          onChange={(p) => setDraft((d) => withProtocol(d, p))}
        />
        {draft.protocol === "tspl" && (
          <Choice
            label="Jenis kertas"
            options={Object.entries(LABEL_TYPES).map(([k, v]) => [k, v.label])}
            value={draft.labelType}
            onChange={(labelType) => setDraft((d) => ({ ...d, labelType }))}
          />
        )}
        <Choice
          label="Lebar kertas"
          options={widths}
          value={draft.paperWidth}
          onChange={(paperWidth) => setDraft((d) => ({ ...d, paperWidth }))}
        />
        <Choice
          label="Hasil gambar"
          options={Object.entries(IMG_ALGOS)}
          value={draft.imgAlgo}
          onChange={(imgAlgo) => setDraft((d) => ({ ...d, imgAlgo: imgAlgo as PrintAlgorithm }))}
        />
        {draft.protocol === "escpos" && (
          <div className="space-y-1.5">
            <Choice
              label="Pangkas pinggir kosong"
              options={[
                ["off", "Tidak"],
                ["on", "Ya"],
              ]}
              value={draft.cropColumns ? "on" : "off"}
              onChange={(v) => setDraft((d) => ({ ...d, cropColumns: v === "on" }))}
            />
            <p className="text-sm text-aurum-text-muted">
              Masih dicoba. Setelah diaktifkan, cek hasil cetaknya lurus dan tidak bergeser.
            </p>
          </div>
        )}
      </div>
    </Modal>
  );
}
