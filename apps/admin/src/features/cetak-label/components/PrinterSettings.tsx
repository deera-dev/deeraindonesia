import { ChoiceChips, Fold } from "@deera/shared/components/aurum";
import { ESCPOS_PAPER_WIDTHS, PRINTER_PROTOCOLS } from "../hooks";

const labelIn = (map: Record<string, { label: string }>, key: string) => map[key]?.label ?? key;
const optionsOf = (map: Record<string, { label: string }>) =>
  Object.entries(map).map(([value, { label }]) => ({ value, label }));

export default function PrinterSettings({
  protocol,
  onProtocol,
  paperWidth,
  onPaperWidth,
}: {
  protocol: string;
  onProtocol: (value: string) => void;
  paperWidth: string;
  onPaperWidth: (value: string) => void;
}) {
  return (
    <Fold title="Printer" summary={labelIn(PRINTER_PROTOCOLS, protocol)}>
      <div className="space-y-4">
        <ChoiceChips
          label="Protokol printer"
          hideLabel
          options={optionsOf(PRINTER_PROTOCOLS)}
          value={[protocol]}
          onToggle={onProtocol}
        />
        {protocol === "escpos" && (
          <div>
            <ChoiceChips
              label="Lebar kertas ESC/POS"
              options={optionsOf(ESCPOS_PAPER_WIDTHS)}
              value={[String(paperWidth)]}
              onToggle={onPaperWidth}
            />
            <p className="mt-2 font-body text-sm text-aurum-text-muted">
              Pilih kertas yang terpasang, biar labelnya tercetak di tengah.
            </p>
          </div>
        )}
      </div>
    </Fold>
  );
}
