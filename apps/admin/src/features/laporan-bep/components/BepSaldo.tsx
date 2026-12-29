import type { BepFigures } from "../hooks";
import { fmtRp, fmtTanggalLong } from "../utils";
import Explain from "./Explain";
import StatCard from "./StatCard";

const tone = (n: number) => (n < 0 ? "text-aurum-danger" : "text-aurum-success");

export default function BepSaldo({
  saldoAkhir,
  saldoBersih,
  totalUtangBahan,
  startDate,
}: Pick<BepFigures, "saldoAkhir" | "saldoBersih" | "totalUtangBahan"> & { startDate: string }) {
  return (
    <section className="rounded-[22px] bg-aurum-surface p-4 space-y-2 font-body">
      <h2 className="text-base font-extrabold text-aurum-text">Saldo</h2>
      <div className="grid grid-cols-2 gap-2">
        <StatCard label="Untung pasar" value={fmtRp(saldoAkhir)} accent={tone(saldoAkhir)} />
        <StatCard
          label="Setelah utang bahan"
          value={fmtRp(saldoBersih)}
          accent={tone(saldoBersih)}
        />
      </div>
      <p className={`text-sm font-semibold ${tone(saldoAkhir)}`}>
        {saldoAkhir < 0
          ? `Untung jualan belum cukup menutup ongkos pasar, masih butuh sekitar ${fmtRp(
              Math.abs(saldoAkhir),
            )} lagi.`
          : "Untung jualan sudah lebih besar dari ongkos pasar."}
      </p>
      <p className={`text-sm font-semibold ${tone(saldoBersih)}`}>
        {saldoBersih < 0
          ? "Kalau semua utang bahan dibayar sekarang, saldonya belum cukup."
          : "Kalau semua utang bahan dibayar sekarang, saldonya masih cukup."}
      </p>
      <Explain>
        Untung pasar adalah total untung dari semua jualan di Cideng dan Tegalgubug, dikurangi
        ongkos transport dan sewa lapak, sejak hari pasar pertama tercatat:{" "}
        <b>{fmtTanggalLong(startDate)}</b>. Kalau lebih, sisanya jadi tabungan yang mengurangi
        jumlah jualan yang perlu dikejar minggu depan. Angka kedua sudah dikurangi utang bahan yang
        belum dibayar ke pemasok, totalnya <b>{fmtRp(totalUtangBahan)}</b>.
      </Explain>
    </section>
  );
}
