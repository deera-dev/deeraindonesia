import { Button, InfoTip, Modal, NumberStepper } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { warnaName } from "../../../shared/warna";
import type { ColorLine, KodeLines } from "../selection";
import type { TransferFormState } from "../useTransferForm";
import SeriControl from "./SeriControl";

const colorsInColumns = "grid grid-cols-2 gap-x-8 [&>*]:border-t [&>*]:border-aurum-border";

function StepperLine({
  line,
  name,
  label,
  stok = line.available,
  note,
  onChange,
}: {
  line: ColorLine;
  name: string;
  label: string;
  stok?: number;
  note?: string;
  onChange: (qty: number) => void;
}) {
  return (
    <div className="flex items-center gap-2 py-1">
      <span className="flex-1 min-w-0 font-body">
        <span className="block text-[15px] font-bold leading-tight break-words">{name}</span>
        <span
          className={`block text-sm font-semibold leading-tight tabular-nums ${line.qty > line.available ? "text-aurum-danger" : "text-aurum-text-muted"}`}
        >
          ada {stok}
          {note && `, ${note}`}
        </span>
      </span>
      <NumberStepper
        label={label}
        value={line.qty > 0 ? line.qty : null}
        max={line.available}
        offersAll
        onChange={(n) => onChange(n ?? 0)}
      />
    </div>
  );
}

export default function ColorSheet({
  item,
  photo,
  from,
  to,
  form,
  onClose,
}: {
  item: KodeLines;
  photo: string | null | undefined;
  from: string;
  to: string;
  form: Pick<TransferFormState, "addSeri" | "removeSeri" | "setQty" | "resetKode">;
  onClose: () => void;
}) {
  const pcs = item.sizes.reduce((s, l) => s + l.pcs, 0);
  const single = item.sizes.length === 1;
  /** Several sizes stand side by side; the colors of a single size fill two columns. */
  const twoColumns =
    useWideScreen(TABLE_WIDTH) && (!single || (item.sizes[0]?.colors.length ?? 0) > 6);
  return (
    <Modal
      open
      size={twoColumns ? "wide" : "default"}
      compact
      closeOnBack
      photo={photo ?? null}
      title={item.kode}
      subtitle={`Dari ${from}, dipilih ${pcs} pcs`}
      onClose={onClose}
      footer={
        <>
          {pcs > 0 && (
            <Button variant="outline" onClick={() => form.resetKode(item.kode)}>
              Kosongkan
            </Button>
          )}
          <Button className={twoColumns ? "ml-auto min-w-[180px]" : "flex-1"} onClick={onClose}>
            Selesai
          </Button>
        </>
      }
    >
      <div className={twoColumns && !single ? "grid grid-cols-2 gap-x-8 items-start" : undefined}>
        {item.sizes.map((line) => (
          <section key={line.size} aria-label={line.size} className="pb-3">
            <div className="sticky top-0 z-10 bg-aurum-surface flex items-center justify-between gap-2 min-h-12">
              <h3 className="font-body text-base font-extrabold">
                {line.size}{" "}
                <span className="text-sm font-semibold text-aurum-text-muted">{line.stok} pcs</span>
              </h3>
              {line.seriMax > 0 && (
                <SeriControl
                  line={line}
                  onAddSeri={() => form.addSeri(line)}
                  onRemoveSeri={() => form.removeSeri(line)}
                  onUncolored={() => {}}
                />
              )}
            </div>
            <div
              className={twoColumns && single ? colorsInColumns : "divide-y divide-aurum-border"}
            >
              {line.colors.map((c) => (
                <StepperLine
                  key={c.key}
                  line={c}
                  name={c.warna ? warnaName(c.warna) : "Stok"}
                  label={`${c.warna || "Stok"}, ${line.size}`}
                  stok={c.stok}
                  note={c.available < c.stok ? `tinggal bisa ${c.available}` : undefined}
                  onChange={(n) => form.setQty(c.key, n, c.available)}
                />
              ))}
              {line.uncolored && (
                <div>
                  <StepperLine
                    line={line.uncolored}
                    name="Tanpa pilih warna"
                    label={`Tanpa pilih warna, ${line.size}`}
                    note={line.colors.length > 0 ? "gabungan semua warna" : undefined}
                    onChange={(n) => form.setQty(line.uncolored!.key, n, line.uncolored!.available)}
                  />
                  <p className="pb-2 inline-flex items-center gap-1 font-body text-sm font-semibold text-aurum-text-muted">
                    Warnanya menyusul
                    <InfoTip
                      text={`Masuk sebagai stok belum berwarna di ${to || "lokasi tujuan"}, otomatis dapat warna saat terjual. Boleh dicampur dengan pilihan per warna.`}
                    />
                  </p>
                </div>
              )}
            </div>
          </section>
        ))}
      </div>
    </Modal>
  );
}
