import { Button } from "@deera/shared/components/aurum";
import { useState } from "react";
import { fmtRp, fmtTanggalPendek } from "../../../shared/lib/format";
import type { Kasbon, KasbonRiwayat } from "../schema";
import { potonganGajianTanggal } from "../utils";

type RiwayatJenis = "bayar" | "tambah";

interface KasbonCardProps {
  k: Kasbon;
  onEdit: (k: Kasbon) => void;
  onCicilan: (k: Kasbon) => void;
  onDelete: (id: string) => void;
  onEditRiwayat: (k: Kasbon, jenis: RiwayatJenis, index: number, entry: KasbonRiwayat) => void;
}

export default function KasbonCard({
  k,
  onEdit,
  onCicilan,
  onDelete,
  onEditRiwayat,
}: KasbonCardProps) {
  const [expanded, setExpanded] = useState(false);
  const persen = k.jumlah > 0 ? Math.round(((k.jumlah - k.sisa) / k.jumlah) * 100) : 0;

  const riwayat = [
    ...(k.cicilan ?? []).map((c, i) => ({ ...c, jenis: "bayar" as RiwayatJenis, _idx: i })),
    ...(k.tambahan ?? []).map((t, i) => ({ ...t, jenis: "tambah" as RiwayatJenis, _idx: i })),
  ].sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime());

  return (
    <div
      className={`bg-aurum-surface border ${k.status === "lunas" ? "border-aurum-success/30" : "border-aurum-border"} p-4`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-body text-sm font-semibold text-aurum-text">
              {k.karyawan?.nama ?? "—"}
            </p>
            <span
              className={`font-body text-[10px] tracking-[0.1em] uppercase px-1.5 py-0.5 border ${
                k.status === "lunas"
                  ? "border-aurum-success/40 text-aurum-success"
                  : "border-aurum-warning/40 text-aurum-warning"
              }`}
            >
              {k.status === "lunas" ? "Lunas" : "Belum Lunas"}
            </span>
          </div>
          <p className="font-body text-xs text-aurum-text-muted mt-0.5">
            {fmtTanggalPendek(k.tanggal)}
          </p>
          {k.keterangan && (
            <p className="font-body text-xs text-aurum-text-muted">{k.keterangan}</p>
          )}
        </div>
        <div className="text-right shrink-0">
          <p className="font-body text-xs text-aurum-text-muted">Sisa</p>
          <p
            className={`font-body tabular-nums text-base leading-none ${k.status === "lunas" ? "text-aurum-success" : "text-aurum-warning"}`}
          >
            {fmtRp(k.sisa)}
          </p>
          <p className="font-body text-xs text-aurum-text-muted/70 mt-0.5">
            dari <span className="font-body tabular-nums">{fmtRp(k.jumlah)}</span>
          </p>
        </div>
      </div>

      <div className="mt-3 h-1.5 bg-aurum-surface-raised rounded-full overflow-hidden">
        <div
          className="h-full bg-aurum-accent rounded-full transition-all"
          style={{ width: `${persen}%` }}
        />
      </div>
      <p className="font-body text-[10px] text-aurum-text-muted/70 mt-1">{persen}% terbayar</p>

      <div className="flex items-center gap-2 mt-3 flex-wrap">
        {k.status !== "lunas" && (
          <Button variant="outline" size="sm" onClick={() => onCicilan(k)}>
            + Bayar Cicilan
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={() => setExpanded((v) => !v)}>
          {expanded ? "Tutup" : `Riwayat (${riwayat.length})`}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => onEdit(k)}>
          Edit
        </Button>
        <Button variant="danger" size="sm" onClick={() => onDelete(k.id)}>
          Hapus
        </Button>
      </div>

      {expanded && riwayat.length > 0 && (
        <div className="mt-3 border-t border-aurum-border pt-3 space-y-1.5">
          {riwayat.map((r, i) => {
            const tglGajian = r.jenis === "bayar" ? potonganGajianTanggal(r.keterangan) : null;
            return (
              <div key={i} className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-body text-xs text-aurum-text">
                    {fmtTanggalPendek(r.tanggal)}{" "}
                    <span
                      className={`text-[10px] uppercase tracking-wide ${r.jenis === "tambah" ? "text-aurum-warning" : "text-aurum-success"}`}
                    >
                      {r.jenis === "tambah"
                        ? "· tambahan"
                        : tglGajian
                          ? "· dipotong dari gaji"
                          : "· bayar"}
                    </span>
                  </p>
                  {tglGajian ? (
                    <p className="font-body text-[10px] text-aurum-text-muted">
                      Gajian Sabtu {fmtTanggalPendek(tglGajian)}
                    </p>
                  ) : (
                    r.keterangan && (
                      <p className="font-body text-[10px] text-aurum-text-muted">{r.keterangan}</p>
                    )
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <p
                    className={`font-body text-sm ${r.jenis === "tambah" ? "text-aurum-warning" : "text-aurum-success"}`}
                  >
                    {r.jenis === "tambah" ? "+" : "−"}
                    <span className="font-body tabular-nums">{fmtRp(r.jumlah)}</span>
                  </p>
                  <button
                    data-testid={`riwayat-edit-${r.jenis}-${r._idx}`}
                    onClick={() => onEditRiwayat(k, r.jenis, r._idx, r)}
                    className="font-body text-[10px] uppercase tracking-wide text-aurum-text-muted hover:text-aurum-accent transition"
                  >
                    Edit
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {expanded && riwayat.length === 0 && (
        <p className="mt-3 font-body text-xs text-aurum-text-muted pt-3 border-t border-aurum-border">
          Belum ada riwayat.
        </p>
      )}
    </div>
  );
}
