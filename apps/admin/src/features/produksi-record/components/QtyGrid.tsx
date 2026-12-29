import { Button, fieldInputClass, NumberField } from "@deera/shared/components/aurum";
import { useState } from "react";
import type { QtyMap } from "../utils";

const colorName = (warna: string) => (warna === "_" || warna === "" ? null : warna);

/** One row per color, sizes side by side. */
export default function QtyGrid({
  sizes,
  columns,
  qty,
  total,
  onChange,
  label = "",
}: {
  sizes: string[];
  columns: string[];
  qty: QtyMap;
  total: number;
  onChange: (next: QtyMap) => void;
  /** Names the code when several grids share a screen. */
  label?: string;
}) {
  const [fill, setFill] = useState("");
  if (sizes.length === 0) return null;
  const prefix = label ? `${label} ` : "";

  function setOne(size: string, warna: string, value: string) {
    onChange({ ...qty, [size]: { ...qty[size], [warna]: value } });
  }

  function fillAll() {
    if (!fill) return;
    const next = { ...qty };
    for (const size of sizes) {
      next[size] = { ...next[size], ...Object.fromEntries(columns.map((c) => [c, fill])) };
    }
    onChange(next);
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <p className="flex-1 font-body text-sm font-bold text-aurum-text-muted">
          Jumlah, total {total} pcs
        </p>
        <NumberField
          kind="integer"
          min={0}
          value={fill}
          aria-label={`${prefix}Jumlah untuk semua`}
          placeholder="20"
          onChange={setFill}
          className={`${fieldInputClass} !w-20 !px-2 text-center`}
        />
        <Button variant="outline" size="sm" disabled={!fill} onClick={fillAll}>
          Isi semua
        </Button>
      </div>
      <div className="space-y-3">
        {columns.map((warna, row) => (
          <div
            key={warna}
            role="group"
            aria-label={`${prefix}${colorName(warna) ?? "Tanpa warna"}`}
          >
            <p className="font-body text-sm font-bold text-aurum-text mb-1">
              {colorName(warna) ?? "Tanpa warna"}
            </p>
            <div className="flex gap-1.5">
              {sizes.map((size) => (
                <label
                  key={size}
                  className="flex-1 min-w-0 font-body text-[13px] font-semibold text-aurum-text-muted"
                >
                  <span className={row === 0 ? "block min-h-8 leading-tight" : "sr-only"}>
                    {size}
                  </span>
                  <NumberField
                    kind="integer"
                    min={0}
                    value={qty[size]?.[warna] ?? ""}
                    placeholder="0"
                    aria-label={`${prefix}${colorName(warna) ? `${warna} ${size}` : size}`}
                    onChange={(v) => setOne(size, warna, v)}
                    className={`${fieldInputClass} !px-1 text-center font-bold tabular-nums`}
                  />
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
