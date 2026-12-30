import { ChoiceChips, NumberField } from "@deera/shared/components/aurum";
import { useState } from "react";
import { fmtRp, fmtSingkat, inputCls } from "../../../shared/lib/format";
import type { KasbonBelumLunas } from "../../kasbon/schema";
import type { NumLike } from "../schema";

const OTHER = "lain";
const QUICK = [100_000, 200_000];

interface KasbonChipsProps {
  kb: KasbonBelumLunas;
  value: NumLike;
  onChange: (v: string) => void;
  /** Without the line above, for a table row. */
  plain?: boolean;
}

/** How much of a kasbon is cut from this week's pay. Last week's cut comes first. */
export default function KasbonChips({ kb, value, onChange, plain }: KasbonChipsProps) {
  const current = Number(value) || 0;
  const last = Number(kb.cicilan?.at(-1)?.jumlah) || 0;
  const amounts = [...new Set([last, ...QUICK])].filter((n) => n > 0 && n < kb.sisa);
  const [typing, setTyping] = useState(
    current > 0 && current !== kb.sisa && !amounts.includes(current),
  );
  const nama = kb.karyawan?.nama ?? "—";

  return (
    <div className={plain ? "space-y-2" : "mt-2 pt-2.5 border-t border-aurum-border space-y-2"}>
      <ChoiceChips
        label={`Potong kasbon, sisa ${fmtRp(kb.sisa)}`}
        options={[
          ...amounts.map((n) => ({ value: String(n), label: fmtSingkat(n) })),
          { value: String(kb.sisa), label: "Lunasi" },
          { value: OTHER, label: "Lain" },
        ]}
        value={[typing ? OTHER : String(current)]}
        onToggle={(v) => {
          if (v === OTHER) {
            setTyping((t) => !t);
            return;
          }
          setTyping(false);
          onChange(!typing && Number(v) === current ? "" : v);
        }}
      />
      {typing && (
        <NumberField
          kind="money"
          aria-label={`Potongan kasbon ${nama}`}
          min={0}
          max={kb.sisa}
          value={value ?? ""}
          onChange={onChange}
          placeholder="Rp 0"
          className={inputCls}
        />
      )}
    </div>
  );
}
