import type { computeProyeksiUtangVsSaldo } from "@deera/shared/lib/bepUtils";

function fmtRp(n: number | null | undefined) {
  const v = Math.round(n ?? 0);
  return (v < 0 ? "-Rp " : "Rp ") + Math.abs(v).toLocaleString("id-ID");
}

function fmtPcs(n: number | null | undefined) {
  return (Math.round((n ?? 0) * 10) / 10).toLocaleString("id-ID");
}

function fmtBulanTahun(bulanStr: string | null | undefined) {
  const d = new Date(bulanStr + "-01T00:00:00");
  return d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
}

export default function ProyeksiUtangBahan({
  proyeksi,
}: {
  proyeksi: ReturnType<typeof computeProyeksiUtangVsSaldo>;
}) {
  return (
    <div className="bg-aurum-surface border border-aurum-border px-4 py-3 space-y-2">
      <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.1em]">
        Proyeksi Utang Bahan vs Saldo BEP
      </p>

      {proyeksi.skedul.length === 0 ? (
        <p className="text-[11px] text-aurum-success font-medium leading-snug">
          Tidak ada utang bahan belum lunas yang tercatat — tidak ada jatuh tempo yang perlu dikejar
          saat ini.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-aurum-surface-raised border border-aurum-border px-3 py-2.5 space-y-0.5">
              <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.1em]">
                Total Utang Belum Lunas
              </p>
              <p className="font-body text-base leading-tight text-aurum-danger">
                {fmtRp(proyeksi.totalUtang)}
              </p>
            </div>
            <div className="bg-aurum-surface-raised border border-aurum-border px-3 py-2.5 space-y-0.5">
              <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.1em]">
                Tren Saldo Bersih/Minggu
              </p>
              <p
                className={`font-body text-base leading-tight ${
                  proyeksi.netPerMinggu < 0 ? "text-aurum-danger" : "text-aurum-success"
                }`}
              >
                {fmtRp(proyeksi.netPerMinggu)}
              </p>
            </div>
          </div>

          {proyeksi.bulanKekurangan ? (
            <div className="px-3 py-2.5 bg-aurum-danger-soft border border-aurum-danger/40 text-aurum-danger text-[11px] leading-snug">
              Mulai <span className="font-bold">{fmtBulanTahun(proyeksi.bulanKekurangan)}</span>,
              proyeksi saldo BELUM CUKUP untuk bayar utang yang jatuh tempo bulan itu. Perlu jual
              tambahan ±
              <span className="font-bold">
                {" "}
                {fmtPcs(
                  proyeksi.skedul.find((s) => s.bulan === proyeksi.bulanKekurangan)
                    ?.pcsTambahanPerMinggu,
                )}{" "}
                pcs/minggu
              </span>{" "}
              di atas tren sekarang, mulai dari sekarang sampai bulan itu.
            </div>
          ) : (
            <div className="px-3 py-2.5 bg-aurum-success-soft border border-aurum-success/40 text-aurum-success text-[11px] leading-snug">
              Aman — berdasarkan tren penjualan saat ini, proyeksi saldo diperkirakan cukup untuk
              semua utang bahan sampai jatuh tempo masing-masing.
            </div>
          )}

          <div className="border border-aurum-border divide-y divide-aurum-border">
            {proyeksi.skedul.map((s) => (
              <div key={s.bulan} className="px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-aurum-text">{fmtBulanTahun(s.bulan)}</p>
                  <p className="text-[10px] text-aurum-text-muted/70">
                    Utang bulan ini {fmtRp(s.utangBulanIni)} · kumulatif {fmtRp(s.cumulativeUtang)}
                  </p>
                  <p className="text-[10px] text-aurum-text-muted/70">
                    Proyeksi saldo {fmtRp(s.saldoProyeksi)}
                  </p>
                </div>
                <span
                  className={`shrink-0 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em] ${
                    s.aman
                      ? "bg-aurum-success-soft text-aurum-success"
                      : "bg-aurum-danger-soft text-aurum-danger"
                  }`}
                >
                  {s.aman ? "Aman" : `Kurang ${fmtRp(Math.abs(s.gap))}`}
                </span>
              </div>
            ))}
          </div>

          <p className="text-[10px] text-aurum-text-muted/70 leading-snug">
            Proyeksi pakai tren mingguan saat ini (untung per pcs × pcs laku/minggu, dikurangi
            ongkos pasar) — ESTIMASI, bukan jaminan. Berubah otomatis kalau pola jualan berubah.
            Utang yang dihitung: semua pembelian bahan dan pinjaman bahan yang statusnya masih
            &quot;belum lunas&quot;.
          </p>
        </>
      )}
    </div>
  );
}
