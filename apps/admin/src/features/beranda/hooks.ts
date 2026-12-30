import { useProducts } from "@deera/shared/features/products/hooks";
import { usePendingTransferCount } from "@deera/shared/features/transfers/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { useMemo } from "react";
import { useNotifications } from "../notifikasi/hooks";
import { useJahitCards } from "../produksi-jahit/hooks";
import { useSampels } from "../produksi-sampel/hooks";
import { useCycleCountDueList, useStokWarnaAll } from "../stok-opname/hooks";
import { usePenjualanTanggalQuery, useTagihanSegeraQuery } from "./queries";
import { addDays, buildPerluTindakan, pasarBesok, sumStokPerLokasi } from "./utils";

export function useBeranda(today: Date = new Date()) {
  const kemarin = localDateStr(addDays(today, -1));
  const sampai = localDateStr(addDays(today, 7));
  const besok = pasarBesok(today);

  const transferMenunggu = usePendingTransferCount();
  const { cards, loading: loadingJahit } = useJahitCards();
  const { sampels, loading: loadingSampel } = useSampels();
  const { products } = useProducts();
  const { dueList, loading: loadingDue } = useCycleCountDueList({ products, loc: "gudang" });
  const tagihan = useTagihanSegeraQuery(sampai);
  const penjualan = usePenjualanTanggalQuery(kemarin);
  const { stokRows, loading: loadingStok } = useStokWarnaAll();
  const { notifications } = useNotifications();
  const wide = useWideScreen(TABLE_WIDTH);

  const tindakan = useMemo(
    () =>
      buildPerluTindakan({
        transferMenunggu,
        jahitBelumDiterima: cards.filter((c) => c.status !== "ready_finishing").length,
        tagihanSegera: tagihan.data?.length ?? 0,
        sampelMenunggu: sampels.filter((s) => s.status === "draft").length,
        hitungStokGudang: dueList.length,
        pasarBesok: besok,
      }),
    [transferMenunggu, cards, tagihan.data, sampels, dueList, besok],
  );

  const stok = useMemo(() => sumStokPerLokasi(stokRows), [stokRows]);

  return {
    tindakan,
    loadingTindakan: loadingJahit || loadingSampel || loadingDue || tagihan.isLoading,
    penjualanKemarin: penjualan.data ?? null,
    loadingPenjualan: penjualan.isLoading,
    stok,
    loadingStok,
    notifTerbaru: notifications.slice(0, wide ? 6 : 3),
  };
}
