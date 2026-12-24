import { fmtRp } from "../../../shared/lib/format";
import { usePerKaryawanRincian } from "../hooks";
import type { KasbonDeduction } from "../schema";

export default function PerKaryawan({
  gajianId,
  kasbonDeds = [],
}: {
  gajianId: string;
  kasbonDeds?: KasbonDeduction[];
}) {
  const { perKaryawan, loading } = usePerKaryawanRincian(gajianId);

  if (loading || perKaryawan.length === 0) return null;

  const dedByNama: Record<string, number> = {};
  for (const d of kasbonDeds) {
    const nama = d.nama || "—";
    dedByNama[nama] = (dedByNama[nama] ?? 0) + (Number(d.jumlah) || 0);
  }

  return (
    <div className="space-y-3">
      <p className="font-body text-[10px] tracking-[0.2em] uppercase text-aurum-text-muted">
        Rincian Per Karyawan
      </p>
      <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3 items-start">
        {perKaryawan.map(([nama, data]) => {
          const potongan = dedByNama[nama] ?? 0;
          const transfer = Math.max(data.total - potongan, 0);
          return (
            <div key={nama} className="bg-aurum-surface-raised p-3 rounded-xl">
              <div className="flex items-center justify-between">
                <span className="font-body text-sm font-semibold text-aurum-text">{nama}</span>
                <span className="font-body tabular-nums text-sm font-bold text-aurum-accent">
                  {fmtRp(transfer)}
                </span>
              </div>
              {(data.nama_bank || data.no_rekening) && (
                <p className="font-body text-[11px] text-aurum-text-muted/70 mt-0.5">
                  {[data.nama_bank, data.no_rekening].filter(Boolean).join(" · ")}
                </p>
              )}
              {potongan > 0 && (
                <p className="font-body text-[11px] text-aurum-danger mt-0.5">
                  <span className="font-body tabular-nums">{fmtRp(data.total)}</span> − Kasbon{" "}
                  <span className="font-body tabular-nums">{fmtRp(potongan)}</span>
                </p>
              )}
              {data.rincian.length > 0 && (
                <div className="mt-2 pt-2 border-t border-aurum-border space-y-0.5">
                  {data.rincian.map((r, i) => (
                    <div
                      key={i}
                      className="flex justify-between font-body text-[11px] text-aurum-text-muted"
                    >
                      <span>{r.label}</span>
                      <span className="font-body tabular-nums">{fmtRp(r.sub)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
