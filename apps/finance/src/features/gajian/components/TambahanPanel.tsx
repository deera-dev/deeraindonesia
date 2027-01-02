import { Button, choiceChipClass, NumberField } from "@deera/shared/components/aurum";
import { type ReactNode, useState } from "react";
import { fmtRp, inputCls, labelCls } from "../../../shared/lib/format";
import type { RingkasanValues, useAutosaveTambahan } from "../hooks";
import type { TambahanItem } from "../schema";
import { BELI_GAS_AMOUNT } from "../utils";

const EMPTY_ROW: TambahanItem = { label: "", jumlah: "" };

interface TambahanPanelProps {
  v: RingkasanValues;
  autosave: Pick<ReturnType<typeof useAutosaveTambahan>, "status" | "saveNow">;
  /** Inside a card that already has a title. */
  inCard?: boolean;
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={choiceChipClass(on)}>
      {children}
    </button>
  );
}

/** Extras on top of the wages: each one is a chip, amounts open only when needed. */
export default function TambahanPanel({ v, autosave, inCard }: TambahanPanelProps) {
  const fieldCls = inCard
    ? inputCls
    : inputCls.replace("bg-aurum-surface-raised", "bg-aurum-surface");
  const [atkOpen, setAtkOpen] = useState(false);
  /** A new row stays out of the draft until something is typed in it. */
  const [newRow, setNewRow] = useState(false);
  const { tambahan, setTambahan, atkPrevJumlah, atkInput } = v;
  const items: TambahanItem[] = newRow ? [...tambahan, EMPTY_ROW] : tambahan;
  const atkJumlah = Number(v.atkJumlah) || 0;
  const showAtk = atkOpen || atkInput !== "";

  function setItem(i: number, k: keyof TambahanItem, val: string) {
    if (i < tambahan.length) {
      setTambahan((p) => p.map((it, idx) => (idx === i ? { ...it, [k]: val } : it)));
    } else if (val !== "") {
      setNewRow(false);
      setTambahan((p) => [...p, { ...EMPTY_ROW, [k]: val }]);
    }
  }

  function removeItem(i: number) {
    if (i < tambahan.length) setTambahan((p) => p.filter((_, idx) => idx !== i));
    else setNewRow(false);
  }

  return (
    <section className="space-y-3">
      {!inCard && <h2 className={labelCls}>Tambahan</h2>}
      <div role="group" aria-label="Tambahan" className="flex flex-wrap gap-2">
        <Chip on={v.pettycashEnabled} onClick={() => v.setPettycashEnabled((p) => !p)}>
          Kas {v.loadingPettycashTerpakai ? "..." : fmtRp(v.pettycashTerpakai)}
        </Chip>
        <Chip on={v.beliGasEnabled} onClick={() => v.setBeliGasEnabled(!v.beliGasEnabled)}>
          Beli Gas {fmtRp(BELI_GAS_AMOUNT)}
        </Chip>
        <Chip on={atkJumlah > 0} onClick={() => setAtkOpen((p) => !p)}>
          {atkJumlah > 0 ? `ATK ${fmtRp(atkJumlah)}` : "+ ATK"}
        </Chip>
        <Chip on={false} onClick={() => setNewRow(true)}>
          + Lain
        </Chip>
      </div>

      {showAtk && (
        <div className="space-y-1.5">
          <label htmlFor="persiapan-atk-input" className={labelCls}>
            Persiapan ATK
          </label>
          <NumberField
            id="persiapan-atk-input"
            kind="money"
            min={0}
            autoFocus={atkOpen}
            value={atkInput}
            onChange={v.setAtkInput}
            placeholder={String(atkPrevJumlah || "0")}
            className={fieldCls}
          />
        </div>
      )}

      {items.map((it, i) => (
        <div key={i} className="flex items-center gap-2">
          <input
            type="text"
            aria-label="Keterangan tambahan"
            value={it.label}
            onChange={(e) => setItem(i, "label", e.target.value)}
            placeholder="Buat apa?"
            className={`${fieldCls} min-w-0 flex-1`}
          />
          <NumberField
            kind="money"
            allowNegative
            aria-label="Jumlah tambahan"
            value={it.jumlah ?? ""}
            onChange={(val) => setItem(i, "jumlah", val)}
            placeholder="Rp"
            className={fieldCls.replace("w-full", "w-28 shrink-0")}
          />
          <button
            type="button"
            aria-label={`Hapus ${it.label || "tambahan"}`}
            onClick={() => removeItem(i)}
            className="shrink-0 w-11 h-11 rounded-full text-xl font-bold text-aurum-danger"
          >
            ×
          </button>
        </div>
      ))}

      <div data-testid="status-simpan" className="flex items-center justify-between gap-3 min-h-8">
        <p className="font-body text-sm font-semibold text-aurum-text-muted">
          {autosave.status === "saving"
            ? "Menyimpan..."
            : autosave.status === "error"
              ? "Belum tersimpan."
              : autosave.status === "waiting"
                ? "Belum tersimpan, menunggu data dimuat."
                : "Tersimpan otomatis."}
        </p>
        {autosave.status === "error" && (
          <Button variant="outline" size="sm" onClick={autosave.saveNow}>
            Coba Lagi
          </Button>
        )}
      </div>
    </section>
  );
}
