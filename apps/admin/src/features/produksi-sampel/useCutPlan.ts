import { useInvalidateProducts } from "@deera/shared/features/products/hooks";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { useBahanOptions } from "../produksi-hpp";
import {
  type BatchSize,
  buildKode,
  fetchHppTemplate,
  genBatchNo,
  useCreateBatches,
} from "../produksi-record";
import { useSetWoSelesaiMutation } from "./queries";
import type { Sampel } from "./schema";
import type { QtyMap } from "./utils";

export interface CutInput {
  angka: string;
  huruf: string;
  sizes: string[];
  warna: string[];
  qty: QtyMap;
  tukang: { id: string; nama: string } | null;
  upahJahit: number;
}

export interface CutResult {
  kode: string;
  total: number;
  cardsFailed: boolean;
  lostPrices?: string[];
  noHpp: boolean;
  notMarked: boolean;
}

const same = (a?: string | null, b?: string | null) =>
  (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

export function useCutPlan() {
  const createBatches = useCreateBatches();
  const invalidateProducts = useInvalidateProducts();
  const { mutateAsync: setSelesai } = useSetWoSelesaiMutation();
  const bahanOptions = useBahanOptions();

  return async (sampel: Sampel, input: CutInput): Promise<CutResult> => {
    const kode = buildKode(input.angka, input.huruf);
    const colors = input.warna.length > 0 ? input.warna : ["_"];
    const sizes: BatchSize[] = input.sizes
      .map((size) => ({
        size,
        warna: colors
          .map((warna) => ({ warna, qty: Number(input.qty[size]?.[warna]) || 0 }))
          .filter((w) => w.qty > 0),
      }))
      .filter((s) => s.warna.length > 0);
    const total = sizes.reduce((n, s) => n + s.warna.reduce((m, w) => m + w.qty, 0), 0);
    const template = await fetchHppTemplate(kode);
    const bahanList = (sampel.bahan_items ?? []).flatMap((b) => {
      const found = bahanOptions.find(
        (o) => same(o.nama_bahan, b.nama_bahan) && same(o.kode_bahan, b.kode_bahan),
      );
      return found ? [found] : [];
    });

    const { failures, lostPrices } = await createBatches(
      [
        {
          kode,
          bahan: sampel.bahan_items?.[0]?.nama_bahan ?? "",
          activeVariants: SIZE_PRESETS.filter((p) => sizes.some((s) => s.size === p.size)),
          warnaList: input.warna,
          sizes,
          totalKain: total,
          template,
          upahJahit: input.upahJahit,
        },
      ],
      {
        sampelId: sampel.id,
        batchNo: genBatchNo(),
        tanggal: localDateStr(),
        tukangPotongId: input.tukang?.id ?? null,
        tukangPotongNama: input.tukang?.nama ?? null,
        upahJahit: input.upahJahit,
        bahanList,
      },
    );
    invalidateProducts();
    const notMarked = await setSelesai({ sampel, selesai: true }).then(
      () => false,
      () => true,
    );
    return {
      kode,
      total,
      cardsFailed: failures.length > 0,
      lostPrices,
      noHpp: !template,
      notMarked,
    };
  };
}
