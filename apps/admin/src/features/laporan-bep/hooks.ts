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
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { getMarketLocation } from "@deera/shared/lib/marketDay";
import { useMemo } from "react";
import type { BiayaPasarPayload } from "./api";
import { useBepSourcesQuery, useSaveBiayaPasarMutation } from "./queries";
import { type DefaultBiaya, MARKET_LOCS } from "./utils";

export function useBepData() {
  const { data, isLoading, error } = useBepSourcesQuery();
  return useMemo(() => {
    const biayaMap: BiayaMap = {};
    for (const r of data?.biayaRows ?? []) biayaMap[r.lokasi as string] = r;
    const validHpp = (data?.hppTotals ?? []).filter((t) => t > 0);
    return {
      loading: isLoading,
      loadError: error ? friendlyError("memuat data BEP", error) : null,
      biayaMap,
      salesRows: data?.salesRows ?? [],
      utangRows: data?.utangRows ?? [],
      hppRataRata: validHpp.length > 0 ? validHpp.reduce((s, t) => s + t, 0) / validHpp.length : 0,
    };
  }, [data, isLoading, error]);
}

export function useBepFigures() {
  const { loading, loadError, biayaMap, salesRows, hppRataRata, utangRows } = useBepData();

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

  return {
    loading,
    loadError,
    biayaMap,
    belumAdaConfig,
    hppRataRata,
    marginPerPcs,
    hargaJualRataRata,
    startDate,
    ledger,
    saldoAkhir,
    totalUtangBahan,
    saldoBersih,
    kebutuhanBahan,
    proyeksiUtang,
    targetMingguIni,
    targetProduksi,
    todayLoc,
    isMarketDay,
    todayLedger,
    bepByLokasi,
  };
}

export type BepFigures = ReturnType<typeof useBepFigures>;

export function useSaveBiayaPasar() {
  const { mutateAsync } = useSaveBiayaPasarMutation();
  return (payloads: BiayaPasarPayload[]) => mutateAsync(payloads);
}
