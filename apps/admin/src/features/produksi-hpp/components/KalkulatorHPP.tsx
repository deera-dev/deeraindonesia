import {
  Button,
  ChoiceChips,
  Fold,
  fieldInputClass,
  NumberField,
  StickyActions,
} from "@deera/shared/components/aurum";
import { useMemo, useState } from "react";
import type { HppConfigMap, HppTemplate } from "../schema";
import {
  avgPemakaianBahan,
  type BiayaLainRow,
  biayaTetapKalkulator,
  fmtRp,
  type HitungBahanResult,
  hitungBahanMulti,
  hppTargetDari,
} from "../utils";
import { cardCls, Field, headingCls, MoneyLine, mutedCls } from "./fields";
import KalkulatorBahanRow, { type KalkulatorJenis, type KalkulatorRow } from "./KalkulatorBahanRow";

const DEFAULT_MARGIN = 40;
let rowSeq = 0;
const mkRow = (jenis: KalkulatorJenis, cari: boolean): KalkulatorRow => ({
  id: ++rowSeq,
  jenis,
  cari,
  pakai: null,
  harga: null,
});
const initialRows = () => [mkRow("motif", true), mkRow("polos", false)];

/** The answer in two short lines, for the bar that never scrolls away. */
function answer(hasil: HitungBahanResult, cariLabel: string) {
  if (!hasil) return { summary: "Isi targetnya dulu", total: undefined };
  if (hasil.tipe === "cek") {
    return {
      summary: hasil.over ? "Lebih dari target" : "Sisa dari target",
      total: `${fmtRp(Math.abs(hasil.selisih))} per baju`,
    };
  }
  return hasil.over
    ? { summary: `${cariLabel}, harga maksimal`, total: "Nggak kebagian" }
    : {
        summary: `${cariLabel}, harga maksimal`,
        total: `${fmtRp(hasil.hargaMaksPerYard)} per yard`,
      };
}

function Rincian({
  hasil,
  tetap,
}: {
  hasil: NonNullable<HitungBahanResult>;
  tetap: { rows: BiayaLainRow[]; total: number };
}) {
  return (
    <section aria-label="Hitungannya" className={cardCls}>
      <h2 className={headingCls}>Hitungannya</h2>
      <div className="space-y-1.5">
        <MoneyLine label="Target HPP" value={fmtRp(hasil.hppMaks)} />
        <MoneyLine label="Biaya tetap" value={`− ${fmtRp(tetap.total)}`} />
        {hasil.bahanDiketahui > 0 && (
          <MoneyLine label="Bahan lain" value={`− ${fmtRp(hasil.bahanDiketahui)}`} />
        )}
        {hasil.tipe === "cari" && (
          <MoneyLine
            label="Sisa buat bahan yang dicari"
            value={fmtRp(Math.max(hasil.budgetCari, 0))}
          />
        )}
      </div>
      <Fold title="Isi biaya tetap" summary={fmtRp(tetap.total)}>
        <div className="space-y-1.5">
          {tetap.rows.map((r) => (
            <MoneyLine key={r.label} label={r.label} value={fmtRp(r.val)} />
          ))}
        </div>
      </Fold>
    </section>
  );
}

/** Highest fabric price that still fits the target. Nothing here is saved. */
export default function KalkulatorHPP({
  config,
  templates,
}: {
  config: HppConfigMap | null | undefined;
  templates: HppTemplate[] | null | undefined;
}) {
  const [mode, setMode] = useState<"jual" | "hpp">("jual");
  const [hargaJual, setHargaJual] = useState("");
  const [marginPct, setMarginPct] = useState(String(DEFAULT_MARGIN));
  const [hppTarget, setHppTarget] = useState("");
  const [tipe, setTipe] = useState<"gamis" | "midi">("gamis");
  const [rows, setRows] = useState(initialRows);

  const stats = useMemo(() => avgPemakaianBahan(templates), [templates]);
  const tetap = useMemo(
    () => biayaTetapKalkulator({ tipe, config, templates }),
    [tipe, config, templates],
  );
  const hppMaks = hppTargetDari({ mode, hargaJual, marginPct, hppTarget });
  const effRows = rows.map((r) => ({
    cari: r.cari,
    pakai: r.pakai ?? stats[r.jenis]?.avg ?? 0,
    harga: r.harga ?? stats[r.jenis]?.avgHarga ?? 0,
    jenis: r.jenis,
  }));
  const hasil = hitungBahanMulti({ hppMaks, biayaTetap: tetap.total, rows: effRows });
  const cariJenis = [...new Set(effRows.filter((r) => r.cari).map((r) => r.jenis))];
  const onlyJenis = cariJenis.length === 1 ? cariJenis[0]! : null;
  const refHarga = onlyJenis && stats[onlyJenis]?.avgHarga;
  const { summary, total } = answer(hasil, onlyJenis ? `Bahan ${onlyJenis}` : "Bahan");

  const patchRow = (id: number, patch: Partial<KalkulatorRow>) =>
    setRows((p) => p.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  function reset() {
    setMode("jual");
    setHargaJual("");
    setMarginPct(String(DEFAULT_MARGIN));
    setHppTarget("");
    setTipe("gamis");
    setRows(initialRows());
  }

  return (
    <div>
      <div className="max-w-6xl lg:max-w-none space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-4 lg:items-start">
        <div className="space-y-3">
          <section aria-label="Target" className={cardCls}>
            <p className={mutedCls}>
              Cari harga bahan paling mahal yang masih masuk target. Nggak ada yang kesimpan.
            </p>
            <ChoiceChips<"jual" | "hpp">
              label="Targetnya dari"
              options={[
                { value: "jual", label: "Harga jual" },
                { value: "hpp", label: "HPP" },
              ]}
              value={[mode]}
              onToggle={setMode}
            />
            {mode === "jual" ? (
              <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-2">
                <Field label="Harga jual per baju">
                  {(id) => (
                    <NumberField
                      id={id}
                      kind="money"
                      min={0}
                      value={hargaJual}
                      onChange={setHargaJual}
                      placeholder="285.000"
                      className={fieldInputClass}
                    />
                  )}
                </Field>
                <Field label="Margin (%)">
                  {(id) => (
                    <NumberField
                      id={id}
                      kind="decimal"
                      min={0}
                      max={95}
                      value={marginPct}
                      onChange={setMarginPct}
                      className={fieldInputClass}
                    />
                  )}
                </Field>
              </div>
            ) : (
              <Field label="HPP paling tinggi per baju">
                {(id) => (
                  <NumberField
                    id={id}
                    kind="money"
                    min={0}
                    value={hppTarget}
                    onChange={setHppTarget}
                    placeholder="160.000"
                    className={fieldInputClass}
                  />
                )}
              </Field>
            )}
            <ChoiceChips<"gamis" | "midi">
              label="Model"
              options={[
                { value: "gamis", label: "Gamis" },
                { value: "midi", label: "Midi" },
              ]}
              value={[tipe]}
              onToggle={setTipe}
            />
          </section>
        </div>
        <div className="space-y-3 lg:col-start-2 lg:row-start-1 lg:row-span-2 xl:space-y-0 xl:grid xl:grid-cols-2 xl:gap-4 xl:items-start">
          {rows.map((r) => (
            <KalkulatorBahanRow
              key={r.id}
              row={r}
              stat={stats[r.jenis]}
              canRemove={rows.length > 1}
              onChange={(patch) => patchRow(r.id, patch)}
              onJenis={(jenis) => patchRow(r.id, { jenis, pakai: null, harga: null })}
              onRemove={() => setRows((p) => p.filter((x) => x.id !== r.id))}
            />
          ))}
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setRows((p) => [...p, mkRow("polos", false)])}
          >
            + Bahan
          </Button>
          <p className={`px-1 xl:col-span-2 ${mutedCls}`}>
            Rata-ratanya dari semua HPP, jadi ikut berubah kalau ada HPP baru.
          </p>
        </div>
        {hasil && (
          <div className="space-y-3">
            <Rincian hasil={hasil} tetap={tetap} />
            {hasil.tipe === "cari" && hasil.over && (
              <p className="px-1 font-body text-sm font-semibold text-aurum-danger">
                Biaya tetap sama bahan lain udah lebih dari target. Naikin harga jual, turunin
                margin, atau cari bahan yang lebih murah.
              </p>
            )}
            {!!refHarga && hasil.tipe === "cari" && !hasil.over && (
              <p className={`px-1 ${mutedCls}`}>
                Harga bahan {onlyJenis} sekarang rata-rata {fmtRp(refHarga)} per yard,{" "}
                {refHarga <= hasil.hargaMaksPerYard ? "masih masuk." : "kemahalan."}
              </p>
            )}
          </div>
        )}
      </div>
      <div data-testid="kalkulator-hasil" className="contents">
        <StickyActions
          summary={summary}
          total={total}
          className="mt-4 -mx-4 md:mx-0 md:rounded-[22px]"
        >
          <Button variant="outline" onClick={reset}>
            Ulang dari awal
          </Button>
        </StickyActions>
      </div>
    </div>
  );
}
