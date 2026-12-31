import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { supabase } from "@deera/shared/lib/supabase";
import type { BatchEntry, BatchSize, ExistingProduct, ProductSize } from "./schema";
import { BatchStoppedError, fmtRp } from "./utils";

const presetOrder = (size: string) => {
  const i = SIZE_PRESETS.findIndex((p: { size: string }) => p.size === size);
  return i < 0 ? SIZE_PRESETS.length : i;
};

export interface KeptProduct {
  bahan: string | null;
  hpp: number;
  variants: ProductSize[];
  warna: string[];
}

/** The product after another cut: nothing it already had goes missing. */
export function keepProduct(
  existing: ExistingProduct,
  cut: Pick<BatchEntry, "bahan" | "activeVariants" | "warnaList" | "template">,
): KeptProduct {
  const own = existing.variants ?? [];
  const added = cut.activeVariants
    .filter((v) => !own.some((o) => o.size === v.size))
    .map((v) => ({ size: v.size, harga: 0, ld: v.ld, pb: v.pb }));
  return {
    bahan: cut.bahan?.trim() || existing.bahan,
    hpp: Number(cut.template?.total_hpp) || Number(existing.hpp) || 0,
    variants: [...own, ...added].sort((a, b) => presetOrder(a.size) - presetOrder(b.size)),
    warna: [...new Set([...(existing.warna ?? []), ...cut.warnaList])],
  };
}

/** Saving a batch always writes price 0, and HPP 0 when the code has no HPP template. */
export const needsPutBack = (kept: KeptProduct, cut: Pick<BatchEntry, "template">): boolean =>
  kept.variants.some((v) => Number(v.harga) > 0) ||
  kept.hpp !== (Number(cut.template?.total_hpp) || 0);

const describePrices = (kode: string, kept: KeptProduct): string =>
  `${kode}: ${[
    ...kept.variants.filter((v) => Number(v.harga) > 0).map((v) => `${v.size} ${fmtRp(v.harga)}`),
    ...(kept.hpp > 0 ? [`HPP ${fmtRp(kept.hpp)}`] : []),
  ].join(", ")}`;

/** Read straight from the table: a stale copy would write old prices back. */
export async function readProduct(kode: string): Promise<ExistingProduct | null> {
  const { data, error } = await supabase
    .from("products")
    .select("bahan, hpp, variants, warna")
    .eq("kode", kode)
    .maybeSingle();
  if (error) {
    console.error("readProduct error:", error);
    throw new BatchStoppedError(
      `Data ${kode} yang sekarang gagal dibaca, jadi potongannya belum disimpan. Cek internet, terus coba lagi.`,
    );
  }
  return data as ExistingProduct | null;
}

/** Sizes and colors an edited batch brought in: the product needs them too, or their stock has no home. */
export async function addCutToProduct(kode: string, sizes: BatchSize[]): Promise<void> {
  const existing = await readProduct(kode);
  if (!existing) return;
  const cut = sizes.filter((s) => s.warna.some((w) => w.qty > 0));
  const { variants, warna } = keepProduct(existing, {
    activeVariants: cut.map(
      ({ size }) => SIZE_PRESETS.find((p) => p.size === size) ?? { size, ld: 0, pb: 0 },
    ),
    warnaList: cut.flatMap((s) =>
      s.warna.filter((w) => w.qty > 0 && w.warna !== "_").map((w) => w.warna),
    ),
    template: null,
  });
  if (
    variants.length === (existing.variants ?? []).length &&
    warna.length === (existing.warna ?? []).length
  )
    return;
  const { error } = await supabase
    .from("products")
    .update({ variants, warna })
    .eq("kode", kode)
    .select("kode");
  if (error) throw error;
}

const PUT_BACK_WAITS = [0, 500, 1500];

/** The batch is already saved here, so a failure is reported instead of thrown. */
export async function putBack(kode: string, kept: KeptProduct): Promise<string | null> {
  for (const wait of PUT_BACK_WAITS) {
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    const { data, error } = await supabase
      .from("products")
      .update(kept)
      .eq("kode", kode)
      .select("kode");
    if (!error && data?.length) return null;
    console.error("putBack error:", error ?? `no product ${kode}`);
  }
  return describePrices(kode, kept);
}
