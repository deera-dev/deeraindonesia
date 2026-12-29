import { Button, ChoiceChips, NumberField, NumberStepper } from "@deera/shared/components/aurum";
import { useId } from "react";
import { fmtRp, inputCls, labelCls, linkCls } from "../../../shared/lib/format";
import type { FinishingDraft } from "../finishingDraft";
import type { NumLike, ProdukOption } from "../schema";
import { deriveKancingPerPcs } from "../utils";
import KodeField from "./KodeField";

interface ProdukFinishingProps {
  it: FinishingDraft;
  index: number;
  kode: string;
  subtotal: number;
  kancingPerPcs: number;
  open: boolean;
  onOpen: () => void;
  onChange: (patch: Partial<FinishingDraft>) => void;
  onRemove?: () => void;
  produkList: ProdukOption[];
  /** pcs sewn in all production, only to compare with. */
  produksiPcs: number;
  kancingHpp: NumLike;
}

/** One code: pcs right on the row, buttons and holes behind "Ubah". */
export default function ProdukFinishing({
  it,
  index,
  kode,
  subtotal,
  kancingPerPcs,
  open,
  onOpen,
  onChange,
  onRemove,
  produkList,
  produksiPcs,
  kancingHpp,
}: ProdukFinishingProps) {
  const id = useId();
  const extras = [
    kancingPerPcs > 0 && `${kancingPerPcs} kancing`,
    it.pakai_lubang && "pakai lubang",
  ].filter(Boolean);

  return (
    <div className="py-2.5">
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0 font-body">
          <p className="text-base font-extrabold leading-snug text-aurum-text break-words">
            {kode || "Kode baru"}
          </p>
          <p className="text-sm font-semibold tabular-nums text-aurum-text-muted">
            {[fmtRp(subtotal), ...extras].join(", ")}
          </p>
          <button
            type="button"
            aria-expanded={open}
            aria-label={`${open ? "Tutup" : "Ubah"} ${kode || "kode baru"}`}
            onClick={onOpen}
            className={`${linkCls} min-h-8`}
          >
            {open ? "Tutup" : "Ubah"}
          </button>
        </div>
        <NumberStepper
          label={kode || `produk ${index + 1}`}
          value={it.jumlah === "" ? null : Number(it.jumlah)}
          placeholder={it._o?.jumlah != null ? String(it._o.jumlah) : "0"}
          onChange={(n) => onChange({ jumlah: n === null ? "" : String(n) })}
        />
      </div>

      {open && (
        <div className="pt-3 space-y-4">
          <KodeField
            testId={`produk-input-${index}`}
            value={it.kode_produk}
            saved={it._o?.kode_produk}
            produkList={produkList}
            onChange={(v) => onChange({ kode_produk: v })}
          />
          {kode && (
            <p className="font-body text-sm font-semibold text-aurum-text-muted">
              Total produksi {produksiPcs} pcs
              {kancingHpp != null && `, kancing di HPP ${kancingHpp} per pcs`}
            </p>
          )}
          <div className="space-y-1.5">
            <label htmlFor={`${id}-kancing`} className={labelCls}>
              Kancing per pcs
            </label>
            <NumberField
              id={`${id}-kancing`}
              kind="integer"
              min={0}
              data-testid={`kancing-per-pcs-${index}`}
              value={it.kancing_per_pcs}
              onChange={(v) => onChange({ kancing_per_pcs: v })}
              placeholder={String(deriveKancingPerPcs(it._o) || Number(kancingHpp) || 0)}
              className={inputCls}
            />
          </div>
          <ChoiceChips
            label="Pakai lubang?"
            options={[
              { value: "tidak", label: "Tidak" },
              { value: "ya", label: "Pakai lubang" },
            ]}
            value={[it.pakai_lubang ? "ya" : "tidak"]}
            onToggle={(v) => onChange({ pakai_lubang: v === "ya" })}
          />
          {it.pakai_lubang && (
            <div className="space-y-1.5">
              <label htmlFor={`${id}-lubang`} className={labelCls}>
                Lubang per pcs
              </label>
              <NumberField
                id={`${id}-lubang`}
                kind="integer"
                min={0}
                data-testid={`lubang-per-pcs-${index}`}
                value={it.lubang_per_pcs}
                onChange={(v) => onChange({ lubang_per_pcs: v })}
                placeholder={it._o?.lubang_per_pcs != null ? String(it._o.lubang_per_pcs) : "0"}
                className={inputCls}
              />
            </div>
          )}
          {onRemove && (
            <Button variant="ghost" size="sm" className="text-aurum-danger" onClick={onRemove}>
              Hapus produk
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
