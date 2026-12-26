import {
  type BiayaMap,
  computeBepLokasi,
  computeKebutuhanBahanMingguan,
  computeMarginPerPcs,
  computeProyeksiUtangVsSaldo,
  computeSaldoHarian,
  computeTargetProduksi,
  DEFAULT_BIAYA_PASAR,
  findEarliestMarketDate,
  getSisaHariMingguIni,
  localDateStr,
} from "@deera/shared/lib/bepUtils";
import { getMarketLocation } from "@deera/shared/lib/marketDay";
import { useMemo, useState } from "react";
import { useBepData } from "../hooks";
import { type DefaultBiaya, fmtPcs, fmtRp, fmtTanggalLong, LOC_LABEL, MARKET_LOCS } from "../utils";
import BiayaPasarModal from "./BiayaPasarModal";
import ProyeksiUtangBahan from "./ProyeksiUtangBahan";
import SaldoTrendChart from "./SaldoTrendChart";
import StatCard from "./StatCard";

export default function BepReport() {
  const { loading, loadError, biayaMap, salesRows, hppRataRata, utangRows } = useBepData();
  const [showBiayaModal, setShowBiayaModal] = useState(false);

  const effectiveBiayaMap = useMemo(() => {
    const out: BiayaMap = {};
    for (const loc of MARKET_LOCS) {
      const row = biayaMap[loc];
      const sudahDiatur =
        row && ((row.transport_per_trip ?? 0) > 0 || (row.sewa_lapak_per_tahun ?? 0) > 0);
      out[loc] = sudahDiatur ? row : (DEFAULT_BIAYA_PASAR as DefaultBiaya)[loc];
    }
    return out;
  }, [biayaMap]);

  const { marginPerPcs, hargaJualRataRata } = useMemo(
    () => computeMarginPerPcs(salesRows),
    [salesRows],
  );

  const startDate = useMemo(() => findEarliestMarketDate(salesRows), [salesRows]);

  const { ledger, saldoAkhir } = useMemo(() => {
    if (!startDate) return { ledger: [], saldoAkhir: 0 };
    return computeSaldoHarian({ salesRows, biayaMap: effectiveBiayaMap, marginPerPcs, startDate });
  }, [salesRows, effectiveBiayaMap, marginPerPcs, startDate]);

  const totalUtangBahan = useMemo(
    () =>
      utangRows.reduce((s, u) => s + ((u.total_harga ?? 0) > 0 ? (u.total_harga as number) : 0), 0),
    [utangRows],
  );
  const saldoBersih = saldoAkhir - totalUtangBahan;

  const kebutuhanBahan = useMemo(
    () => computeKebutuhanBahanMingguan(salesRows, hppRataRata),
    [salesRows, hppRataRata],
  );

  const proyeksiUtang = useMemo(
    () =>
      computeProyeksiUtangVsSaldo({
        utangRows,
        saldoSaatIni: saldoAkhir,
        marginPerPcs,
        pcsPerMinggu: kebutuhanBahan.pcsPerMinggu,
        biayaMap: effectiveBiayaMap,
      }),
    [utangRows, saldoAkhir, marginPerPcs, kebutuhanBahan.pcsPerMinggu, effectiveBiayaMap],
  );

  const pcsTambahanPerMinggu = proyeksiUtang.bulanKekurangan
    ? (proyeksiUtang.skedul.find((s) => s.bulan === proyeksiUtang.bulanKekurangan)
        ?.pcsTambahanPerMinggu ?? 0)
    : 0;

  const targetProduksi = useMemo(
    () =>
      computeTargetProduksi({
        saldoBerjalan: saldoAkhir,
        biayaMap: effectiveBiayaMap,
        marginPerPcs,
        biayaPerPcs: hppRataRata,
        pcsTambahanPerMinggu,
      }),
    [saldoAkhir, effectiveBiayaMap, marginPerPcs, hppRataRata, pcsTambahanPerMinggu],
  );

  const targetMingguIni = useMemo(
    () =>
      computeTargetProduksi({
        saldoBerjalan: saldoAkhir,
        biayaMap: effectiveBiayaMap,
        marginPerPcs,
        biayaPerPcs: hppRataRata,
        mulaiOffsetHari: 0,
        hariKeDepan: getSisaHariMingguIni(),
        pcsTambahanPerMinggu,
      }),
    [saldoAkhir, effectiveBiayaMap, marginPerPcs, hppRataRata, pcsTambahanPerMinggu],
  );

  const today = localDateStr();
  const todayLoc = getMarketLocation(new Date());
  const isMarketDay = todayLoc !== "gudang";
  const todayLedger = ledger.find((l) => l.tanggal === today && l.lokasi === todayLoc);

  const bepByLokasi = useMemo(() => {
    const out: Record<string, ReturnType<typeof computeBepLokasi>> = {};
    for (const loc of MARKET_LOCS)
      out[loc] = computeBepLokasi(effectiveBiayaMap[loc], loc, marginPerPcs, hargaJualRataRata);
    return out;
  }, [effectiveBiayaMap, marginPerPcs, hargaJualRataRata]);

  const belumAdaConfig = MARKET_LOCS.some(
    (loc) =>
      (effectiveBiayaMap[loc]?.transport_per_trip ?? 0) === 0 &&
      (effectiveBiayaMap[loc]?.sewa_lapak_per_tahun ?? 0) === 0,
  );

  if (loading) {
    return (
      <p className="text-center text-base text-aurum-text-muted py-16 tracking-[0.1em]">
        Memuat data BEP...
      </p>
    );
  }

  return (
    <div className="p-4 space-y-4">
      {loadError && (
        <div className="px-4 py-3 bg-aurum-danger-soft border border-aurum-danger/40 text-aurum-danger text-sm font-body">
          ⚠ {loadError}
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="font-body text-xs tracking-[0.15em] uppercase text-aurum-text-muted">
          Break-Even Point Keseluruhan
        </p>
        <button
          onClick={() => setShowBiayaModal(true)}
          className="px-3 py-1.5 font-body text-[11px] tracking-[0.1em] uppercase border border-aurum-border text-aurum-text-muted hover:border-aurum-accent hover:text-aurum-accent transition"
        >
          ⚙ Atur Biaya Pasar
        </button>
      </div>

      {belumAdaConfig && (
        <div className="px-4 py-3 bg-aurum-warning-soft border border-aurum-warning/40 text-aurum-warning text-sm font-body">
          Biaya transport &amp; sewa lapak belum diisi — tap &quot;Atur Biaya Pasar&quot; supaya
          hitungan BEP akurat.
        </div>
      )}

      {!startDate ? (
        <p className="text-center text-sm text-aurum-text-muted/70 py-16">
          Belum ada transaksi pasar (Cideng/Tegalgubug) yang tercatat — BEP akan mulai dihitung
          begitu ada transaksi pertama.
        </p>
      ) : (
        <>
          <div
            className={`bg-aurum-surface border-2 px-4 py-4 text-center ${
              saldoAkhir < 0 ? "border-aurum-danger" : "border-aurum-accent"
            }`}
          >
            <p className="font-body text-[10px] uppercase tracking-wide text-aurum-text-muted">
              Saldo Untung Pasar (Gabungan)
            </p>
            <p
              className={`font-body text-2xl leading-none mt-1 ${
                saldoAkhir < 0 ? "text-aurum-danger" : "text-aurum-accent"
              }`}
            >
              {fmtRp(saldoAkhir)}
            </p>
            <p className="text-[10px] text-aurum-text-muted/70 mt-2 leading-snug">
              Ini total untung dari semua jualan di pasar (Cideng &amp; Tegalgubug), dikurangi
              ongkos pasar (ongkos transport dan sewa lapak) — dihitung sejak hari pasar pertama
              tercatat: <span className="font-semibold">{fmtTanggalLong(startDate)}</span>.
            </p>
            <p
              className={`text-[10px] font-semibold mt-2 leading-snug ${
                saldoAkhir < 0 ? "text-aurum-danger" : "text-aurum-success"
              }`}
            >
              {saldoAkhir < 0
                ? `Untung jualan belum cukup menutup ongkos pasar — masih butuh sekitar ${fmtRp(
                    Math.abs(saldoAkhir),
                  )} lagi dari untung jualan ke depan.`
                : "Untung jualan sudah lebih besar dari ongkos pasar — sisa di atas jadi tabungan yang mengurangi jumlah jualan yang perlu dikejar minggu-minggu depan."}
            </p>

            <div className="mt-3 pt-3 border-t border-aurum-border">
              <p className="font-body text-[10px] uppercase tracking-wide text-aurum-text-muted">
                Saldo Bersih (Setelah Utang Bahan)
              </p>
              <p
                className={`font-body text-xl leading-none mt-1 ${
                  saldoBersih < 0 ? "text-aurum-danger" : "text-aurum-success"
                }`}
              >
                {fmtRp(saldoBersih)}
              </p>
              <p className="text-[10px] text-aurum-text-muted/70 mt-1.5 leading-snug">
                Saldo di atas belum memperhitungkan utang bahan kain yang masih harus dibayar ke
                pemasok/toko bahan, totalnya{" "}
                <span className="font-semibold">{fmtRp(totalUtangBahan)}</span>. Setelah utang itu
                dikurangkan, inilah saldo yang sebenarnya — seandainya semua utang bahan ditagih
                hari ini.
              </p>
              <p
                className={`text-[10px] font-semibold mt-1.5 leading-snug ${
                  saldoBersih < 0 ? "text-aurum-danger" : "text-aurum-success"
                }`}
              >
                {saldoBersih < 0
                  ? "Hasilnya minus — tabungan dari untung jualan pasar belum cukup untuk melunasi semua utang bahan itu."
                  : "Hasilnya masih positif — tabungan dari untung jualan pasar masih cukup, walau semua utang bahan dilunasi sekarang."}
              </p>
            </div>
          </div>

          {ledger.length >= 2 && (
            <div className="bg-aurum-surface border border-aurum-border px-3 py-3">
              <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.1em] mb-1">
                Tren BEP ({Math.min(ledger.length, 45)} hari terakhir) — bar = posisi hari itu,
                garis = saldo kumulatif
              </p>
              <SaldoTrendChart ledger={ledger} />
            </div>
          )}

          {isMarketDay && todayLedger && (
            <div className="bg-aurum-accent-soft border-2 border-aurum-accent/60 px-4 py-3 space-y-2">
              <p className="text-xs font-bold text-aurum-accent uppercase tracking-[0.1em]">
                Status BEP Hari Ini · {LOC_LABEL[todayLoc]}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <StatCard label="Target Pcs" value={fmtPcs(todayLedger.targetPcsHariIni)} />
                <StatCard
                  label="Pcs Laku"
                  value={fmtPcs(todayLedger.pcsLakuAktual)}
                  accent="text-aurum-success"
                />
              </div>
              {todayLedger.targetPcsHariIni > 0 ? (
                <div className="w-full h-2 bg-aurum-border rounded-full overflow-hidden">
                  <div
                    className="h-full bg-aurum-accent transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        (todayLedger.pcsLakuAktual / todayLedger.targetPcsHariIni) * 100,
                      )}%`,
                    }}
                  />
                </div>
              ) : (
                <p className="text-[11px] text-aurum-success font-medium">
                  Sudah tertutup tabungan — target hari ini 0 pcs.
                </p>
              )}
            </div>
          )}

          <div className="bg-aurum-surface border border-aurum-border">
            <p className="px-4 py-2 text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.1em] border-b border-aurum-border">
              BEP per Lokasi
            </p>
            {MARKET_LOCS.map((loc) => {
              const b = bepByLokasi[loc]!;
              return (
                <div key={loc} className="px-4 py-3 border-b border-aurum-border last:border-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="font-body text-sm font-semibold text-aurum-text">
                      {LOC_LABEL[loc]}
                    </p>
                    <p className="text-[10px] text-aurum-text-muted/70">
                      HPP Pasar/hari {fmtRp(b.hppPasar.perHari)}
                    </p>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-center">
                    {(
                      [
                        ["Hari", b.pcsPerHari],
                        ["Minggu", b.pcsPerMinggu],
                        ["Bulan", b.pcsPerBulan],
                        ["Tahun", b.pcsPerTahun],
                      ] as [string, number | null | undefined][]
                    ).map(([label, val]) => (
                      <div key={label} className="bg-aurum-surface-raised py-1.5">
                        <p className="text-[9px] text-aurum-text-muted/70 uppercase">{label}</p>
                        <p className="text-xs font-semibold text-aurum-text">{fmtPcs(val)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-aurum-surface border border-aurum-border px-4 py-3 space-y-2">
            <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.1em]">
              Target Jualan Minggu Ini
            </p>
            <div className="grid grid-cols-2 gap-2">
              <StatCard
                label="Perlu Terjual"
                value={`${fmtPcs(targetMingguIni.targetProduksiPcs)} pcs`}
              />
              <StatCard
                label="Modal Kalau Produksi Baru"
                value={fmtRp(targetMingguIni.modalBahanDibutuhkan)}
              />
            </div>
            <p className="text-[10px] text-aurum-text-muted/70 leading-snug">
              Sisa hari pasar minggu kalender ini (mulai hari ini) diperkirakan ongkos pasarnya{" "}
              {fmtRp(targetMingguIni.hppPasarPeriode)} — setelah dikurangi saldo tabungan saat ini,
              kebutuhan dari ongkos pasar saja ada di {fmtPcs(targetMingguIni.pcsOngkosPasar)} pcs.
              {targetMingguIni.pcsKejarUtang > 0
                ? ` Ditambah ${fmtPcs(targetMingguIni.pcsKejarUtang)} pcs porsi cicilan supaya utang bahan yang jatuh tempo terdekat tetap kekejar (detail bulannya di kartu "Proyeksi Utang Bahan" di bawah).`
                : " Belum perlu tambahan porsi kejar utang bahan — tren jualan saat ini sudah diperkirakan cukup sampai jatuh tempo terdekat."}
            </p>
          </div>

          <div className="bg-aurum-surface border border-aurum-border px-4 py-3 space-y-2">
            <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.1em]">
              Target Jualan Minggu Depan
            </p>
            <div className="grid grid-cols-2 gap-2">
              <StatCard
                label="Perlu Terjual"
                value={`${fmtPcs(targetProduksi.targetProduksiPcs)} pcs`}
              />
              <StatCard
                label="Modal Kalau Produksi Baru"
                value={fmtRp(targetProduksi.modalBahanDibutuhkan)}
              />
            </div>
            <p className="text-[10px] text-aurum-text-muted/70 leading-snug">
              Minggu depan (7 hari penuh) ongkos pasar diperkirakan{" "}
              {fmtRp(targetProduksi.hppPasarPeriode)} — setelah dikurangi saldo tabungan saat ini,
              kebutuhan dari ongkos pasar saja ada di {fmtPcs(targetProduksi.pcsOngkosPasar)} pcs.
              {targetProduksi.pcsKejarUtang > 0
                ? ` Ditambah ${fmtPcs(targetProduksi.pcsKejarUtang)} pcs porsi cicilan kejar utang bahan — pace mingguan yang sama dengan target minggu ini, supaya utang yang sama tidak ditagih dua kali.`
                : " Belum perlu tambahan porsi kejar utang bahan — tren jualan saat ini sudah diperkirakan cukup sampai jatuh tempo terdekat."}{" "}
              Boleh dari mana saja (tidak harus di pasar). &quot;Modal Kalau Produksi Baru&quot;
              HANYA berlaku kalau pcs sebanyak itu harus dibuat baru (bukan dari stok yang sudah
              ada), dihitung dari rata-rata HPP {hppRataRata > 0 ? fmtRp(hppRataRata) : "—"}/pcs
              (semua Template HPP yang sudah dibuat).
            </p>
          </div>

          <div className="bg-aurum-surface border border-aurum-border px-4 py-3 space-y-2">
            <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.1em]">
              Estimasi Modal Bahan — Restock Rutin
            </p>
            <div className="grid grid-cols-2 gap-2">
              <StatCard
                label="Pcs Terjual/Minggu"
                value={`${fmtPcs(kebutuhanBahan.pcsPerMinggu)} pcs`}
                sub="rata-rata, semua lokasi"
              />
              <StatCard
                label="Modal Bahan Dibutuhkan"
                value={fmtRp(kebutuhanBahan.modalBahanMingguan)}
                accent="text-aurum-accent"
              />
            </div>
            <p className="text-[10px] text-aurum-text-muted/70 leading-snug">
              Ini BUKAN soal BEP — beda dari kartu di atas. Ini perkiraan modal bahan supaya stok
              yang terjual terus ke-restock, dihitung dari rata-rata{" "}
              {fmtPcs(kebutuhanBahan.pcsPerMinggu)} pcs/minggu (semua lokasi,{" "}
              {Math.round(kebutuhanBahan.effectiveWindowDays)} hari terakhir) × rata-rata HPP{" "}
              {hppRataRata > 0 ? fmtRp(hppRataRata) : "—"}/pcs. Tetap muncul walau saldo BEP di atas
              sudah surplus, karena restock rutin jalan terus terlepas dari status BEP. Ini angka
              MODAL yang idealnya disiapkan (akrual) — untuk cek apakah uang kas-nya sudah tersedia,
              lihat Kas → kategori &quot;Bahan &amp; Produksi&quot; di Keuangan.
            </p>
          </div>

          <ProyeksiUtangBahan proyeksi={proyeksiUtang} />

          <p className="text-center text-[10px] text-aurum-text-muted/70">
            Margin per pcs (60 hari terakhir, dari transaksi asli): {fmtRp(marginPerPcs)} · harga
            jual rata-rata {fmtRp(hargaJualRataRata)}
          </p>
        </>
      )}

      {showBiayaModal && (
        <BiayaPasarModal
          biayaMap={biayaMap}
          onClose={() => setShowBiayaModal(false)}
          onSaved={() => {
            setShowBiayaModal(false);
          }}
        />
      )}
    </div>
  );
}
