import {
  type ColorGroup,
  colorGroups,
  type GenRow,
  lineupNames,
  MAIN_KEY,
  type ProductInfo,
  type SetRow,
  sameWarna,
} from "./groups.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface Pick {
  key: string;
  warna: string;
}

export interface CopyRequest {
  sourceId: string;
  kode: string;
  picks: Pick[];
}

/** What a set needs besides its photos, so it can be regenerated later. */
export interface SetExtras {
  model_id: string | null;
  pose_id: string | null;
  background_mode: string;
  background_preset_id: string | null;
  background_description: string | null;
  accessory_preset_ids: unknown;
  product_images: Record<string, unknown> | null;
}

export interface PlannedPhoto {
  source: GenRow;
  image_role: string;
  variant_warna: string | null;
  variant_product_images: unknown;
}

export interface CopyPlan {
  set: Record<string, unknown>;
  photos: PlannedPhoto[];
}

export function requireId(value: unknown, message: string): string {
  if (typeof value !== "string" || !UUID.test(value)) throw new Error(message);
  return value;
}

export function requireKode(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) throw new Error("Pilih kode produknya dulu.");
  return value.trim();
}

export function parseCopyRequest(raw: unknown): CopyRequest {
  const body = (raw ?? {}) as Record<string, unknown>;
  const picks = (Array.isArray(body.picks) ? body.picks : []).map((p) => {
    const { key, warna } = (p ?? {}) as Record<string, unknown>;
    if (typeof key !== "string" || typeof warna !== "string" || !warna.trim()) {
      throw new Error("Pilihan warnanya nggak lengkap. Buka ulang, terus pilih lagi.");
    }
    return { key, warna };
  });
  return {
    sourceId: requireId(body.sourceId, "Hasil foto asalnya nggak ketemu."),
    kode: requireKode(body.kode),
    picks,
  };
}

function checkedPicks(picks: Pick[], groups: ColorGroup[], target: ProductInfo): Pick[] {
  if (target.warna.length === 0) {
    if (!groups.some((g) => g.main)) throw new Error("Foto utamanya belum jadi.");
    return [{ key: MAIN_KEY, warna: "" }];
  }
  const checked = picks.map((p) => {
    if (!groups.some((g) => g.key === p.key)) {
      throw new Error("Fotonya berubah barusan. Tutup, terus buka lagi.");
    }
    const warna = target.warna.find((w) => sameWarna(w, p.warna));
    if (!warna) throw new Error(`Warna ${p.warna} nggak ada di ${target.kode}.`);
    return { key: p.key, warna };
  });
  if (checked.length === 0) throw new Error("Pilih minimal satu warna.");
  if (new Set(checked.map((p) => p.key)).size !== checked.length) {
    throw new Error("Satu foto cuma bisa jadi satu warna.");
  }
  if (new Set(checked.map((p) => p.warna)).size !== checked.length) {
    throw new Error("Ada warna yang kepilih dua kali.");
  }
  return checked;
}

const PROMOTED: Record<string, string> = { seri: "utama", seri_angle: "angle" };

/** The colour of the lineup in the other code, or null when that code doesn't have it. */
function lineupWarna(
  name: string,
  groups: ColorGroup[],
  picks: Pick[],
  target: ProductInfo,
): string | null {
  const group = groups.find((g) => g.warna && sameWarna(g.warna, name));
  if (group) return picks.find((p) => p.key === group.key)?.warna ?? null;
  return target.warna.find((w) => sameWarna(w, name)) ?? null;
}

export function planCopy(
  source: SetRow & SetExtras,
  sourceColors: string[],
  target: ProductInfo,
  wanted: Pick[],
): CopyPlan {
  const groups = colorGroups(source, sourceColors);
  const picks = checkedPicks(wanted, groups, target).sort(
    (a, b) => target.warna.indexOf(a.warna) - target.warna.indexOf(b.warna),
  );
  const main = picks.find((p) => p.key === MAIN_KEY) ?? (picks[0] as Pick);
  const groupOf = (p: Pick) => groups.find((g) => g.key === p.key) as ColorGroup;

  const photos = [main, ...picks.filter((p) => p !== main)].flatMap((p) =>
    groupOf(p).gens.map((g): PlannedPhoto => {
      const plain = { source: g, variant_warna: null, variant_product_images: null };
      if (p.key === MAIN_KEY) return { ...plain, image_role: g.image_role };
      if (p === main) return { ...plain, image_role: PROMOTED[g.image_role] as string };
      return {
        source: g,
        image_role: g.image_role,
        variant_warna: p.warna,
        variant_product_images: g.variant_product_images,
      };
    }),
  );

  const uploads = source.product_images ?? {};
  const promoted = main.key === MAIN_KEY ? null : groupOf(main).gens[0];
  const promotedPhoto = (promoted?.variant_product_images as { image?: string } | null)?.image;
  const refs = Array.isArray(source.lineup_color_refs)
    ? (source.lineup_color_refs as { warna: string; image: string }[])
    : [];
  const mapped = (name: string) => lineupWarna(name, groups, picks, target);
  const order = Array.isArray(source.lineup_color_order)
    ? (source.lineup_color_order as string[])
    : lineupNames(source);

  return {
    photos,
    set: {
      product_kode: target.kode,
      product_warna: main.warna || source.product_warna,
      model_id: source.model_id,
      pose_id: source.pose_id,
      background_mode: source.background_mode,
      background_preset_id: source.background_preset_id,
      background_description: source.background_description,
      accessory_preset_ids: source.accessory_preset_ids,
      product_images: promoted ? { front: promotedPhoto ?? "", usePin: uploads.usePin } : uploads,
      lineup_color_refs: refs.flatMap((r) => {
        const warna = mapped(r.warna);
        return warna ? [{ ...r, warna }] : [];
      }),
      lineup_color_order: order.flatMap((name) => mapped(name) ?? []),
      status: "completed",
      total_cost: 0,
    },
  };
}
