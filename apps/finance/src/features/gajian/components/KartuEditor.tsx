import { ChoiceChips, NumberField } from "@deera/shared/components/aurum";
import { useId } from "react";
import { fmtRp, inputCls, labelCls } from "../../../shared/lib/format";
import { type KartuDraft, kartuText } from "../jahitDraft";
import type { ProdukOption } from "../schema";
import { JAHIT_MARKS } from "../utils";
import KodeField from "./KodeField";
import UpahChips from "./UpahChips";

interface KartuEditorProps {
  it: KartuDraft;
  index: number;
  produkList: ProdukOption[];
  onChange: (
    k: "kode" | "ukuran" | "warna" | "jumlah" | "upah",
    v: string | number,
    /** With a wage: true when it is only the default again, not a choice. */
    rateMissing?: boolean,
  ) => void;
  /** A deposited card: its code, size and color come from the card itself. */
  fixed?: boolean;
  lastRate?: number | null;
}

/** Shows the saved choice as chosen, also when the product no longer lists it. */
function withSaved(options: string[], saved: string) {
  const all = saved && !options.includes(saved) ? [saved, ...options] : options;
  return all.map((o) => ({ value: o, label: o }));
}

export default function KartuEditor({
  it,
  index,
  produkList,
  onChange,
  fixed,
  lastRate,
}: KartuEditorProps) {
  const id = useId();
  const produk = produkList.find((p) => p.kode === kartuText(it, "kode"));
  const sizes = (produk?.variants ?? []).map((v) => v.size).filter((s): s is string => Boolean(s));
  const colors = (produk?.warna ?? []).filter(Boolean);
  const last = it.historicalUpah ?? lastRate;

  return (
    <div className="space-y-4">
      {!fixed && (
        <>
          <KodeField
            testId={`kode-input-${index}`}
            value={it.kode}
            saved={it._o?.kode}
            produkList={produkList}
            onChange={(v) => onChange("kode", v)}
          />
          {produk && sizes.length > 0 && (
            <ChoiceChips
              label="Ukuran"
              options={withSaved(sizes, kartuText(it, "ukuran"))}
              value={[kartuText(it, "ukuran")]}
              onToggle={(v) => onChange("ukuran", v)}
            />
          )}
          {produk && colors.length > 0 && (
            <ChoiceChips
              label="Warna"
              options={withSaved(colors, kartuText(it, "warna"))}
              value={[kartuText(it, "warna")]}
              onToggle={(v) => onChange("warna", v)}
            />
          )}
        </>
      )}
      <div className="space-y-1.5">
        <label htmlFor={`${id}-pcs`} className={labelCls}>
          Jumlah (pcs)
        </label>
        <NumberField
          id={`${id}-pcs`}
          kind="integer"
          min={0}
          value={it.jumlah}
          onChange={(v) => onChange("jumlah", v)}
          placeholder={it._o?.jumlah != null ? String(it._o.jumlah) : "0"}
          className={inputCls}
        />
      </div>
      <UpahChips
        key={kartuText(it, "kode")}
        label="Upah per pcs"
        value={it.upah}
        unpicked={it.rateMissing}
        marks={JAHIT_MARKS}
        min={20000}
        max={35000}
        extra={last}
        onChange={(v, unpicked) => onChange("upah", v, unpicked)}
      />
      {last
        ? Number(it.upah) !== last && (
            <p className="font-body text-sm font-semibold text-aurum-warning">
              Sebelumnya upah kode ini {fmtRp(last)}
            </p>
          )
        : null}
    </div>
  );
}
