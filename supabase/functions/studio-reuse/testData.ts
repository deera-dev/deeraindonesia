import type { GenRow, SetRow } from "./groups.ts";
import type { SetExtras } from "./plan.ts";

export const SOURCE_ID = "11111111-1111-4111-8111-111111111111";
export const COLLAGE_ID = "22222222-2222-4222-8222-222222222222";

export function gen(id: string, role: string, warna: string | null = null, extra = {}): GenRow {
  return {
    id,
    image_role: role,
    status: "completed",
    output_image_url: `https://res/${id}.png`,
    output_thumb_url: `https://res/${id}-thumb.jpg`,
    variant_warna: warna,
    variant_product_images: warna ? { image: `https://res/upload-${warna}.jpg` } : null,
    pose_id: null,
    created_at: "2026-12-20T00:00:00Z",
    ...extra,
  };
}

export function sourceSetRow(patch: Partial<SetRow & SetExtras> = {}): SetRow & SetExtras {
  return {
    id: SOURCE_ID,
    product_kode: "D-132-JTB",
    product_warna: "HITAM",
    status: "completed",
    published_at: null,
    created_at: "2026-12-20T00:00:00Z",
    lineup_color_refs: [],
    lineup_color_order: [],
    model_id: "m1",
    pose_id: "p1",
    background_mode: "auto",
    background_preset_id: null,
    background_description: "studio",
    accessory_preset_ids: [],
    product_images: { front: "https://res/front.jpg", back: "https://res/back.jpg", usePin: true },
    ai_generations: [
      gen("u", "utama"),
      gen("a", "angle"),
      gen("s1", "seri", "MARUN"),
      gen("s1b", "seri_angle", "MARUN"),
      gen("s2", "seri", "NAVY"),
      gen(COLLAGE_ID, "kolase_pilihan"),
    ],
    ...patch,
  };
}

export const product = (kode: string, warna: string[], sizes: string[]) => ({
  kode,
  image: `https://res/${kode}.jpg`,
  warna,
  variants: sizes.map((size) => ({ size, harga: 1 })),
});
