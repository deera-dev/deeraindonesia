import {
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
import { formatHarga } from "@deera/shared/lib/constants";
import { getMarketLocation } from "@deera/shared/lib/marketDay";
import { type ReactNode, useEffect, useState } from "react";
import type { LocalSale } from "../../../lib/db";
import { effectiveQty, itemProfit } from "../../../shared/lib/salesUtils";
import { fetchBepSources } from "../hooks";
import type { LaporanSubTab } from "../subTabs";

type BiayaMap = Parameters<typeof computeSaldoHarian>[0]["biayaMap"];

type BepSummary =
  | { loading: boolean; ada: false }
  | {
      loading: false;
      ada: true;
      saldoAkhir: number;
      totalUtangBahan: number;
      saldoBersih: number;
      marginPerPcs: number;
      todayEntry: ReturnType<typeof computeSaldoHarian>["ledger"][number] | undefined;
      isMarketDayToday: boolean;
      todayLocLabel: string | undefined;
      targetMingguIni: ReturnType<typeof computeTargetProduksi>;
      targetMingguDepan: ReturnType<typeof computeTargetProduksi>;
      proyeksiUtang: ReturnType<typeof computeProyeksiUtangVsSaldo>;
    };

const MARKET_LOCS = ["cideng", "tegalgubug"];
const LOC_LABEL: Record<string, string | undefined> = {
  cideng: "Cideng",
  tegalgubug: "Tegalgubug",
};
type DefaultBiaya = Record<string, BiayaMap[string]>;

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

function Stat({ label, value, accent }: { label: ReactNode; value: ReactNode; accent?: string }) {
  return (
    <div>
      <p className="text-[10px] text-aurum-text-muted/70 uppercase tracking-[0.12em]">{label}</p>
      <p className={`font-body text-lg leading-tight mt-1 ${accent ?? "text-aurum-text"}`}>
        {value}
      </p>
    </div>
  );
}

export default function LaporanRingkasan({
  sales,
  onNavigate,
}: {
  sales: LocalSale[];
  onNavigate: (subTab: LaporanSubTab) => void;
}) {
  const realSales = sales.filter((s) => s.type !== "retur");

  const omset = realSales.reduce((s, t) => s + (t.total ?? 0), 0);
  const untung = realSales.reduce(
    (s, t) => s + (t.items ?? []).reduce((ss, item) => ss + itemProfit(item), 0),
    0,
  );
  const totalPcs = realSales.reduce(
    (s, t) => s + (t.items ?? []).reduce((ss, item) => ss + (effectiveQty(item) ?? 0), 0),
    0,
  );
  const marginPct = omset > 0 ? Math.round((untung / omset) * 100) : 0;

  const keluarMap: Record<string, number> = {};
  for (const t of realSales) {
    for (const item of t.items ?? []) {
      const key = `${item.kode}|${item.size}`;
      keluarMap[key] = (keluarMap[key] ?? 0) + effectiveQty(item);
    }
  }
  const topStok = Object.entries(keluarMap)
    .map(([key, qty]) => {
      const [kode, size] = key.split("|");
      return { kode, size, qty };
    })
    .sort((a, b) => b.qty - a.qty)[0];

  const buyerMap: Record<string, { nama: string; total: number }> = {};
  for (const t of realSales) {
    if (!t.buyer_name) continue;
    const key = t.buyer_name.trim().toLowerCase();
    if (!buyerMap[key]) buyerMap[key] = { nama: t.buyer_name, total: 0 };
    (buyerMap[key] as { nama: string; total: number }).total += t.total ?? 0;
  }
  const buyerList = Object.values(buyerMap).sort((a, b) => b.total - a.total);
  const topBuyer = buyerList[0];

  const [bep, setBep] = useState<BepSummary>({ loading: true, ada: false });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [biayaRes, salesRes, hppRes, utangPembelianRes, utangPinjamRes] =
          await fetchBepSources();
        if (cancelled) return;
        if (utangPembelianRes.error)
          console.error("[LaporanRingkasan] bahan_pembelian:", utangPembelianRes.error);
        if (utangPinjamRes.error)
          console.error("[LaporanRingkasan] bahan_pinjam:", utangPinjamRes.error);

        const biayaMap: BiayaMap = {};
        for (const r of biayaRes.data ?? []) biayaMap[r.lokasi] = r;
        const effMap: BiayaMap = {};
        for (const loc of MARKET_LOCS) {
          const row = biayaMap[loc];
          const sudahDiatur =
            row && ((row.transport_per_trip ?? 0) > 0 || (row.sewa_lapak_per_tahun ?? 0) > 0);
          effMap[loc] = sudahDiatur ? row : (DEFAULT_BIAYA_PASAR as DefaultBiaya)[loc];
        }

        const rows = salesRes.data ?? [];
        const startDate = findEarliestMarketDate(rows);
        if (!startDate) {
          if (!cancelled) setBep({ loading: false, ada: false });
          return;
        }

        const { marginPerPcs } = computeMarginPerPcs(rows);
        const { ledger, saldoAkhir } = computeSaldoHarian({
          salesRows: rows,
          biayaMap: effMap,
          marginPerPcs,
          startDate,
        });

        const validTemplates = (hppRes.data ?? []).filter(
          (t: { total_hpp: number | null }) => (t.total_hpp ?? 0) > 0,
        );
        const hppRataRata =
          validTemplates.length > 0
            ? validTemplates.reduce((s: number, t: { total_hpp: number }) => s + t.total_hpp, 0) /
              validTemplates.length
            : 0;

        const utangRows = [...(utangPembelianRes.data ?? []), ...(utangPinjamRes.data ?? [])];
        const totalUtangBahan = utangRows.reduce(
          (s: number, u: { total_harga: number }) => s + (u.total_harga > 0 ? u.total_harga : 0),
          0,
        );

        const { pcsPerMinggu } = computeKebutuhanBahanMingguan(rows, hppRataRata);
        const proyeksiUtang = computeProyeksiUtangVsSaldo({
          utangRows,
          saldoSaatIni: saldoAkhir,
          marginPerPcs,
          pcsPerMinggu,
          biayaMap: effMap,
        });
        const pcsTambahanPerMinggu = proyeksiUtang.bulanKekurangan
          ? (proyeksiUtang.skedul.find((s) => s.bulan === proyeksiUtang.bulanKekurangan)
              ?.pcsTambahanPerMinggu ?? 0)
          : 0;

        const targetMingguDepan = computeTargetProduksi({
          saldoBerjalan: saldoAkhir,
          biayaMap: effMap,
          marginPerPcs,
          biayaPerPcs: hppRataRata,
          pcsTambahanPerMinggu,
        });
        const targetMingguIni = computeTargetProduksi({
          saldoBerjalan: saldoAkhir,
          biayaMap: effMap,
          marginPerPcs,
          biayaPerPcs: hppRataRata,
          mulaiOffsetHari: 0,
          hariKeDepan: getSisaHariMingguIni(),
          pcsTambahanPerMinggu,
        });

        const todayStr = localDateStr();
        const todayLoc = getMarketLocation(new Date());
        const todayEntry = ledger.find((l) => l.tanggal === todayStr);

        if (!cancelled) {
          setBep({
            loading: false,
            ada: true,
            saldoAkhir,
            totalUtangBahan,
            saldoBersih: saldoAkhir - totalUtangBahan,
            marginPerPcs,
            todayEntry,
            isMarketDayToday: todayLoc !== "gudang",
            todayLocLabel: LOC_LABEL[todayLoc],
            targetMingguIni,
            targetMingguDepan,
            proyeksiUtang,
          });
        }
      } catch (err) {
        console.error("[LaporanRingkasan] BEP load error:", err);
        if (!cancelled) setBep({ loading: false, ada: false });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const saldoNeg = bep.ada && bep.saldoAkhir < 0;

  return (
    <div className="p-4 space-y-3">
      <div className="space-y-1 mb-1">
        <p className="font-body text-[10px] tracking-[0.24em] uppercase text-aurum-accent">
          Ringkasan
        </p>
        <p className="text-xs text-aurum-text-muted/70 leading-relaxed">
          Kesimpulan tiap laporan ikut filter tanggal di atas — kecuali kartu BEP, yang saldonya
          akumulatif sejak hari pasar pertama tercatat dan mengikutsertakan untung jualan dari mana
          saja, bukan cuma yang tercatat di hari/lokasi pasar.
        </p>
      </div>

      <div
        className={`relative bg-aurum-surface border-2 overflow-hidden ${
          saldoNeg ? "border-aurum-danger" : "border-aurum-accent"
        }`}
      >
        <div className="px-4 py-2.5 border-b border-aurum-border flex items-center justify-between">
          <p className="font-body text-[11px] text-aurum-text-muted uppercase tracking-[0.18em] font-semibold">
            BEP Keseluruhan
          </p>
          <button
            type="button"
            onClick={() => onNavigate("bep")}
            className="text-[10px] font-body font-semibold text-aurum-accent hover:text-aurum-accent transition uppercase tracking-[0.12em] flex items-center gap-1 flex-shrink-0 border border-aurum-accent/30 hover:border-aurum-accent px-2 py-1"
          >
            Detail <span aria-hidden="true">→</span>
          </button>
        </div>

        {bep.loading ? (
          <p className="text-sm text-aurum-text-muted/70 px-4 py-6 text-center">
            Memuat ringkasan BEP...
          </p>
        ) : !bep.ada ? (
          <p className="text-sm text-aurum-text-muted/70 px-4 py-6 text-center">
            Belum ada transaksi pasar tercatat.
          </p>
        ) : (
          <>
            <div className="px-4 pt-4 pb-3 text-center border-b border-aurum-border">
              <p className="font-body text-[10px] uppercase tracking-[0.2em] text-aurum-text-muted">
                Saldo Untung Pasar
              </p>
              <p
                className={`font-body text-3xl leading-none mt-1.5 ${
                  saldoNeg ? "text-aurum-danger" : "text-aurum-accent"
                }`}
              >
                {fmtRp(bep.saldoAkhir)}
              </p>
              <p
                className={`text-[11px] font-semibold mt-1.5 ${
                  saldoNeg ? "text-aurum-danger" : "text-aurum-success"
                }`}
              >
                {saldoNeg
                  ? "Defisit — ongkos pasar belum tertutup untung."
                  : "Tabungan — ongkos pasar sudah tertutup untung."}
              </p>

              <div className="mt-3 pt-3 border-t border-aurum-border">
                <p className="font-body text-[10px] uppercase tracking-[0.2em] text-aurum-text-muted">
                  Saldo Bersih (Setelah Utang Bahan)
                </p>
                <p
                  className={`font-body text-xl leading-none mt-1 ${
                    bep.saldoBersih < 0 ? "text-aurum-danger" : "text-aurum-success"
                  }`}
                >
                  {fmtRp(bep.saldoBersih)}
                </p>
                <p className="text-[10px] text-aurum-text-muted/70 mt-1.5 leading-snug">
                  Saldo di atas belum memperhitungkan utang bahan kain yang masih harus dibayar ke
                  pemasok/toko bahan, totalnya{" "}
                  <span className="font-semibold">{fmtRp(bep.totalUtangBahan)}</span>.{" "}
                  {bep.saldoBersih < 0
                    ? "Hasilnya minus — tabungan dari untung jualan pasar belum cukup untuk melunasi semua utang bahan itu."
                    : "Hasilnya masih positif — tabungan dari untung jualan pasar masih cukup, walau semua utang bahan dilunasi sekarang."}
                </p>
              </div>
            </div>

            {bep.isMarketDayToday && bep.todayEntry && (
              <div className="px-4 py-3 border-b border-aurum-border">
                <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.12em] mb-2">
                  Status Hari Ini · {bep.todayLocLabel}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Stat label="Target Pcs" value={fmtPcs(bep.todayEntry.targetPcsHariIni)} />
                  <Stat
                    label="Pcs Laku"
                    value={fmtPcs(bep.todayEntry.pcsLakuAktual)}
                    accent="text-aurum-success"
                  />
                </div>
              </div>
            )}

            <div className="px-4 py-3 border-b border-aurum-border">
              <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.12em] mb-2">
                Target Jualan — Minggu Ini &amp; Minggu Depan
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[9px] font-semibold text-aurum-text-muted/70 uppercase tracking-[0.1em] mb-1">
                    Minggu Ini
                  </p>
                  <Stat
                    label="Perlu Terjual"
                    value={`${fmtPcs(bep.targetMingguIni.targetProduksiPcs)} pcs`}
                  />
                </div>
                <div>
                  <p className="text-[9px] font-semibold text-aurum-text-muted/70 uppercase tracking-[0.1em] mb-1">
                    Minggu Depan
                  </p>
                  <Stat
                    label="Perlu Terjual"
                    value={`${fmtPcs(bep.targetMingguDepan.targetProduksiPcs)} pcs`}
                  />
                </div>
              </div>
              <p className="text-[10px] text-aurum-text-muted/70 mt-2 leading-snug">
                Pcs yang perlu terjual (dari mana saja) agar ongkos pasar minggu ini/depan tertutup
                untung, ditambah porsi cicilan kejar utang bahan kalau tren jualan saat ini belum
                cukup buat jatuh tempo terdekat (lihat kartu &quot;Utang Bahan Belum Lunas&quot; di
                bawah). &quot;Minggu Ini&quot; = sisa hari pasar mulai hari ini sampai akhir minggu
                kalender ini. Detail per bulan & modal bahan kalau perlu produksi baru ada di tab
                BEP.
              </p>
            </div>

            <div className="px-4 py-3 border-b border-aurum-border">
              <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.12em] mb-2">
                Utang Bahan Belum Lunas
              </p>
              {bep.proyeksiUtang.skedul.length === 0 ? (
                <p className="text-[11px] text-aurum-success font-medium leading-snug">
                  Tidak ada utang bahan belum lunas tercatat saat ini.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3 mb-2">
                    <Stat
                      label="Total Utang"
                      value={fmtRp(bep.proyeksiUtang.totalUtang)}
                      accent="text-aurum-danger"
                    />
                    <Stat
                      label="Tren Saldo Bersih/Minggu"
                      value={fmtRp(bep.proyeksiUtang.netPerMinggu)}
                      accent={
                        bep.proyeksiUtang.netPerMinggu < 0
                          ? "text-aurum-danger"
                          : "text-aurum-success"
                      }
                    />
                  </div>
                  {bep.proyeksiUtang.bulanKekurangan ? (
                    <p className="text-[11px] text-aurum-danger font-medium leading-snug">
                      ⚠ Mulai {fmtBulanTahun(bep.proyeksiUtang.bulanKekurangan)}, proyeksi saldo
                      BELUM CUKUP untuk bayar utang yang jatuh tempo. Lihat tab BEP → Detail untuk
                      jadwal lengkap &amp; target tambahan/minggu.
                    </p>
                  ) : (
                    <p className="text-[11px] text-aurum-success font-medium leading-snug">
                      Aman — berdasarkan tren penjualan saat ini, proyeksi saldo diperkirakan cukup
                      untuk semua utang bahan sampai jatuh tempo masing-masing.
                    </p>
                  )}
                </>
              )}
            </div>

            <div className="px-4 py-2.5">
              <p className="text-[10px] text-aurum-text-muted/70">
                Margin rata-rata {fmtRp(bep.marginPerPcs)}/pcs (60 hari terakhir)
              </p>
            </div>
          </>
        )}
      </div>

      <div className="relative bg-aurum-surface border border-aurum-border overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-aurum-accent/0 via-aurum-accent/60 to-aurum-accent/0" />
        <div className="px-4 py-3 border-b border-aurum-border flex items-center justify-between">
          <p className="font-body text-[11px] text-aurum-text-muted uppercase tracking-[0.18em] font-semibold">
            Transaksi
          </p>
          <button
            type="button"
            onClick={() => onNavigate("transaksi")}
            className="text-[10px] font-body font-semibold text-aurum-accent hover:text-aurum-accent transition uppercase tracking-[0.12em] flex items-center gap-1 flex-shrink-0 border border-aurum-accent/30 hover:border-aurum-accent px-2 py-1"
          >
            Detail <span aria-hidden="true">→</span>
          </button>
        </div>

        <div className="px-4 py-3.5 border-b border-aurum-border space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Transaksi" value={realSales.length} />
            <Stat label="Pcs Terjual" value={totalPcs} />
            <Stat
              label="Omset"
              value={omset > 0 ? `Rp ${formatHarga(omset)}` : "—"}
              accent="text-aurum-accent"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Stat
              label="Keuntungan"
              value={untung > 0 ? `Rp ${formatHarga(untung)}` : "—"}
              accent="text-aurum-success"
            />
            <Stat label="Margin" value={omset > 0 ? `${marginPct}%` : "—"} />
          </div>
        </div>

        <div className="px-4 py-3 border-b border-aurum-border">
          <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.12em] mb-2">
            Stok
          </p>
          {topStok ? (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] text-aurum-text-muted/70 uppercase tracking-[0.12em]">
                  Produk Terlaris
                </p>
                <p className="font-display text-base text-aurum-text mt-0.5 truncate">
                  {topStok.kode}{" "}
                  <span className="text-aurum-text-muted text-sm">· {topStok.size}</span>
                </p>
              </div>
              <p className="font-body text-lg text-aurum-accent flex-shrink-0">{topStok.qty} pcs</p>
            </div>
          ) : (
            <p className="text-sm text-aurum-text-muted/70">Belum ada data stok</p>
          )}
        </div>

        <div className="px-4 py-3">
          <p className="text-[10px] font-semibold text-aurum-text-muted uppercase tracking-[0.12em] mb-2">
            Pembeli
          </p>
          {topBuyer ? (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[10px] text-aurum-text-muted/70 uppercase tracking-[0.12em]">
                  Top Pembeli
                </p>
                <p className="font-display text-base text-aurum-text mt-0.5 truncate">
                  {topBuyer.nama}
                </p>
              </div>
              <p className="font-body text-lg text-aurum-accent flex-shrink-0">
                Rp {formatHarga(topBuyer.total)}
              </p>
            </div>
          ) : (
            <p className="text-sm text-aurum-text-muted/70">Belum ada data pembeli bernama</p>
          )}
        </div>
      </div>
    </div>
  );
}
