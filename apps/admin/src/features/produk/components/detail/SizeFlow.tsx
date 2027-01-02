import { Button, InfoTip } from "@deera/shared/components/aurum";
import { checkSize, type FlowState, type SizeStat } from "../../detail";

const LABEL: Record<keyof FlowState, string> = {
  produksi: "produksi",
  reject: "reject",
  terjual: "penjualan",
  retur: "retur",
  dikirim: "barang dikirim",
};
const KEYS = Object.keys(LABEL) as (keyof FlowState)[];
const SIGN = { loading: "…", error: "?" };

export default function SizeFlow({
  stat: s,
  showSize,
  state,
  onFix,
}: {
  stat: SizeStat;
  showSize: boolean;
  /** One missing number makes the expected stock wrong, so nothing is offered until all are in. */
  state: FlowState;
  onFix: (target: number) => void;
}) {
  const failed = KEYS.filter((k) => state[k] === "error");
  const check = KEYS.every((k) => state[k] === "ready") ? checkSize(s) : null;
  const num = (k: keyof FlowState) => {
    const now = state[k];
    return <strong className="text-aurum-text">{now === "ready" ? s[k] : SIGN[now]}</strong>;
  };
  const reject = s.reject > 0 ? ` dikurangi reject ${s.reject}` : "";
  const retur = s.retur > 0 ? `, retur ${s.retur}` : "";
  return (
    <div data-testid={`sizestat-${s.size}`} className="font-body text-sm tabular-nums">
      <p className="font-semibold text-aurum-text-muted">
        {showSize && <strong className="font-extrabold text-aurum-text">{s.size}: </strong>}
        Produksi {num("produksi")}
        {s.reject > 0 && <> · Reject {num("reject")}</>} · Terjual {num("terjual")}
        {s.retur > 0 && <> · Retur {num("retur")}</>} · Dikirim {num("dikirim")} · Sisa{" "}
        <strong className="text-aurum-text">{s.stok}</strong>
      </p>
      {failed.length > 0 && (
        <p className="mt-2 p-3 rounded-2xl bg-aurum-warning-soft font-semibold text-aurum-warning">
          Stok seharusnya belum bisa dihitung, data {failed.map((k) => LABEL[k]).join(" dan ")}{" "}
          gagal dimuat. Tutup lalu buka lagi untuk mencoba.
        </p>
      )}
      {check && (
        <div className="mt-2 flex items-center gap-2 p-3 rounded-2xl bg-aurum-warning-soft text-aurum-warning">
          <p className="flex-1 min-w-0 font-semibold">
            {check.seharusnya >= 0 ? (
              <>
                Stok harusnya {check.seharusnya}, tercatat {s.stok}.
              </>
            ) : (
              <>
                Yang laku sudah {check.laku}, lebih dari produksi {s.produksi}
                {reject}. Cek data penjualan atau produksinya.
              </>
            )}{" "}
            <InfoTip
              text={`Sudah laku ${check.laku} pcs (terjual ${s.terjual}${retur}, dikirim ${s.dikirim}) dari produksi ${s.produksi}${reject}. ${
                check.seharusnya >= 0
                  ? "Mungkin ada yang salah waktu hitung stok, cek per warna."
                  : "Mungkin ada yang salah di data penjualan atau produksi, cek per warna."
              }`}
            />
          </p>
          {check.seharusnya >= 0 && (
            <Button
              variant="outline"
              className="shrink-0"
              aria-label={`Benarkan stok ${s.size} ke ${check.seharusnya}`}
              onClick={() => onFix(check.seharusnya)}
            >
              Benarkan ke {check.seharusnya}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
