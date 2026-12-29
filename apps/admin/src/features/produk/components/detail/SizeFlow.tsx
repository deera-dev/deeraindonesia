import { Button, InfoTip } from "@deera/shared/components/aurum";
import { checkSize, type SizeStat } from "../../detail";

export default function SizeFlow({
  stat: s,
  showSize,
  ready,
  onFix,
}: {
  stat: SizeStat;
  showSize: boolean;
  /** False while production is still loading, so no wrong warning shows up. */
  ready: boolean;
  onFix: (target: number) => void;
}) {
  const check = ready ? checkSize(s) : null;
  const retur = s.retur > 0 ? `, retur ${s.retur}` : "";
  return (
    <div data-testid={`sizestat-${s.size}`} className="font-body text-sm tabular-nums">
      <p className="font-semibold text-aurum-text-muted">
        {showSize && <strong className="font-extrabold text-aurum-text">{s.size}: </strong>}
        Produksi <strong className="text-aurum-text">{ready ? s.produksi : "…"}</strong> · Terjual{" "}
        <strong className="text-aurum-text">{s.terjual}</strong>
        {s.retur > 0 && (
          <>
            {" "}
            · Retur <strong className="text-aurum-text">{s.retur}</strong>
          </>
        )}{" "}
        · Dikirim <strong className="text-aurum-text">{s.dikirim}</strong> · Sisa{" "}
        <strong className="text-aurum-text">{s.stok}</strong>
      </p>
      {check && (
        <div className="mt-2 flex items-center gap-2 p-3 rounded-2xl bg-aurum-warning-soft text-aurum-warning">
          <p className="flex-1 min-w-0 font-semibold">
            {check.seharusnya >= 0 ? (
              <>
                Stok harusnya {check.seharusnya}, tercatat {s.stok}.
              </>
            ) : (
              <>
                Yang laku sudah {check.laku}, lebih dari produksi {s.produksi}. Cek data penjualan
                atau produksinya.
              </>
            )}{" "}
            <InfoTip
              text={`Sudah laku ${check.laku} pcs (terjual ${s.terjual}${retur}, dikirim ${s.dikirim}) dari produksi ${s.produksi}. ${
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
