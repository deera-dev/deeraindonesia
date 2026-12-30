import type { BepFigures } from "../hooks";
import { fmtPcs, fmtRp } from "../utils";
import Explain from "./Explain";
import StatCard from "./StatCard";

type Target = BepFigures["targetProduksi"];

function TargetStats({ target }: { target: Target }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <StatCard label="Perlu terjual" value={`${fmtPcs(target.targetProduksiPcs)} pcs`} />
      <StatCard label="Modal produksi baru" value={fmtRp(target.modalBahanDibutuhkan)} />
    </div>
  );
}

const utangText = (pcs: number) =>
  pcs > 0
    ? `Ditambah ${fmtPcs(pcs)} pcs porsi cicilan supaya utang bahan yang jatuh tempo terdekat tetap kekejar.`
    : "Belum perlu tambahan buat kejar utang bahan, jualan sekarang diperkirakan cukup sampai jatuh tempo terdekat.";

export function TargetMingguIni({ target }: { target: Target }) {
  return (
    <section className="rounded-[22px] bg-aurum-surface p-4 space-y-2 font-body">
      <h2 className="text-base font-extrabold text-aurum-text">Minggu ini</h2>
      <TargetStats target={target} />
      <Explain>
        Ongkos pasar di sisa minggu ini, mulai hari ini, diperkirakan{" "}
        {fmtRp(target.hppPasarPeriode)}. Setelah dikurangi saldo tabungan, dari ongkos pasar saja
        perlu {fmtPcs(target.pcsOngkosPasar)} pcs. {utangText(target.pcsKejarUtang)}
      </Explain>
    </section>
  );
}

export function TargetMingguDepan({
  target,
  hppRataRata,
}: {
  target: Target;
  hppRataRata: number;
}) {
  return (
    <div className="space-y-2">
      <TargetStats target={target} />
      <Explain>
        Ongkos pasar minggu depan, 7 hari penuh, diperkirakan {fmtRp(target.hppPasarPeriode)}.
        Setelah dikurangi saldo tabungan, dari ongkos pasar saja perlu{" "}
        {fmtPcs(target.pcsOngkosPasar)} pcs. {utangText(target.pcsKejarUtang)}{" "}
        {target.pcsKejarUtang > 0 &&
          "Jumlahnya sama dengan target minggu ini, supaya utang yang sama tidak ditagih dua kali. "}
        Boleh terjual di mana saja, tidak harus di pasar. Modal produksi baru hanya berlaku kalau
        barangnya harus dibuat baru, bukan dari stok yang ada, dihitung dari rata-rata HPP{" "}
        {hppRataRata > 0 ? fmtRp(hppRataRata) : "yang belum ada"} per pcs dari semua Template HPP.
      </Explain>
    </div>
  );
}

export function RestockRutin({
  kebutuhan,
  hppRataRata,
}: {
  kebutuhan: BepFigures["kebutuhanBahan"];
  hppRataRata: number;
}) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <StatCard
          label="Terjual per minggu"
          value={`${fmtPcs(kebutuhan.pcsPerMinggu)} pcs`}
          sub="rata-rata, semua lokasi"
        />
        <StatCard label="Modal bahan" value={fmtRp(kebutuhan.modalBahanMingguan)} />
      </div>
      <Explain>
        Ini bukan soal BEP. Ini perkiraan modal bahan per minggu buat produksi baru sebanyak yang
        terjual, dihitung dari {fmtPcs(kebutuhan.pcsPerMinggu)} pcs per minggu di semua lokasi (
        {Math.round(kebutuhan.effectiveWindowDays)} hari terakhir) dikali rata-rata HPP{" "}
        {hppRataRata > 0 ? fmtRp(hppRataRata) : "yang belum ada"} per pcs. Tetap muncul walau saldo
        sudah lebih, karena barang yang habis perlu diganti produksi baru dari bahan lain. Untuk cek
        uang kasnya sudah ada atau belum, lihat Kas, kategori &quot;Bahan &amp; Produksi&quot; di
        Keuangan.
      </Explain>
    </div>
  );
}
