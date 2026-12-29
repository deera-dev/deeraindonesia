import type { computeProyeksiUtangVsSaldo } from "@deera/shared/lib/bepUtils";
import Explain from "./Explain";
import StatCard from "./StatCard";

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
    <div className="space-y-2 font-body text-sm">
      {proyeksi.skedul.length === 0 ? (
        <p className="font-semibold text-aurum-success">
          Tidak ada utang bahan yang belum lunas, jadi tidak ada jatuh tempo yang perlu dikejar.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <StatCard
              label="Utang belum lunas"
              value={fmtRp(proyeksi.totalUtang)}
              accent="text-aurum-danger"
            />
            <StatCard
              label="Saldo bersih per minggu"
              value={fmtRp(proyeksi.netPerMinggu)}
              accent={proyeksi.netPerMinggu < 0 ? "text-aurum-danger" : "text-aurum-success"}
            />
          </div>

          {proyeksi.bulanKekurangan ? (
            <div className="px-3 py-2.5 rounded-2xl bg-aurum-danger-soft text-aurum-danger">
              Mulai <span className="font-bold">{fmtBulanTahun(proyeksi.bulanKekurangan)}</span>,
              saldonya diperkirakan belum cukup untuk bayar utang yang jatuh tempo bulan itu. Perlu
              jual tambahan ±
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
            <div className="px-3 py-2.5 rounded-2xl bg-aurum-success-soft text-aurum-success">
              Aman. Dengan jualan seperti sekarang, saldo diperkirakan cukup untuk semua utang bahan
              sampai jatuh temponya.
            </div>
          )}

          <div className="divide-y divide-aurum-border">
            {proyeksi.skedul.map((s) => (
              <div key={s.bulan} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <p className="text-base font-bold text-aurum-text">{fmtBulanTahun(s.bulan)}</p>
                  <p className="text-aurum-text-muted">
                    Utang bulan ini {fmtRp(s.utangBulanIni)} · kumulatif {fmtRp(s.cumulativeUtang)}
                  </p>
                  <p className="text-aurum-text-muted">Proyeksi saldo {fmtRp(s.saldoProyeksi)}</p>
                </div>
                <span
                  className={`shrink-0 px-2.5 py-0.5 rounded-full font-bold ${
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

          <Explain>
            Perkiraan ini memakai jualan mingguan sekarang: untung per pcs dikali pcs laku per
            minggu, dikurangi ongkos pasar. Ini perkiraan, bukan jaminan, dan berubah kalau pola
            jualan berubah. Utang yang dihitung: semua pembelian dan pinjaman bahan yang statusnya
            masih &quot;belum lunas&quot;.
          </Explain>
        </>
      )}
    </div>
  );
}
