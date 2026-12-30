import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import type { StoredImage } from "../studio-ai-image/storage.ts";
import {
  buildInfoBar,
  COLLAGE_HEIGHT,
  COLLAGE_WIDTH,
  INFO_BAR_HEIGHT,
} from "../studio-template/collage.ts";
import {
  buildCaptionBar,
  LINEUP_CAPTION_HEIGHT,
  orderedLabels,
} from "../studio-template/lineup.ts";
import { el, type VNode } from "../studio-template/vdom.ts";
import { lineupNames, type SetRow } from "./groups.ts";
import { requireId } from "./plan.ts";

const MAX_SIZE_TEXT = 40;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];
const REMAKE = "Kolase ini nggak bisa diganti tulisannya. Bikin lagi dari tab Kolase.";

export interface PngSize {
  width: number;
  height: number;
}

export function pngSize(bytes: Uint8Array): PngSize | null {
  if (bytes.length < 24 || PNG_SIGNATURE.some((b, i) => bytes[i] !== b)) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

export async function fetchPngSize(
  url: string,
  fetchFn: typeof fetch = fetch,
): Promise<PngSize | null> {
  const res = await fetchFn(url, { headers: { Range: "bytes=0-31" } });
  if (!res.ok) throw new Error("Gambar kolase lamanya nggak kebuka. Coba lagi.");
  return pngSize(new Uint8Array(await res.arrayBuffer()));
}

export function sizeText(raw: unknown): string | undefined {
  const text = typeof raw === "string" ? raw.trim() : "";
  if (text.length > MAX_SIZE_TEXT) {
    throw new Error(`Tulisan ukurannya maksimal ${MAX_SIZE_TEXT} huruf.`);
  }
  return text || undefined;
}

/** Same picture, new strip at the bottom. The photos above the strip stay as they are. */
function withStrip(imageUrl: string, height: number, strip: number, bar: VNode): VNode {
  return el(
    "div",
    { style: { display: "flex", position: "relative", width: COLLAGE_WIDTH, height } },
    el("img", {
      src: imageUrl,
      width: COLLAGE_WIDTH,
      height,
      style: { width: COLLAGE_WIDTH, height },
    }),
    el(
      "div",
      { style: { display: "flex", position: "absolute", left: 0, top: height - strip } },
      bar,
    ),
  );
}

/** Null when the collage has no strip, so there is no code on it to change. */
export function collageHeightWithStrip(size: PngSize | null): number | null {
  if (!size || size.width !== COLLAGE_WIDTH) throw new Error(REMAKE);
  if (size.height === COLLAGE_HEIGHT) return null;
  if (size.height !== COLLAGE_HEIGHT + INFO_BAR_HEIGHT) throw new Error(REMAKE);
  return size.height;
}

export function relabelCollage(input: {
  imageUrl: string;
  height: number;
  kode: string;
  size?: string;
}): VNode {
  return withStrip(input.imageUrl, input.height, INFO_BAR_HEIGHT, buildInfoBar(input));
}

export function relabelLineup(input: {
  imageUrl: string;
  height: number;
  kode: string;
  labels: string[];
}): VNode {
  return withStrip(
    input.imageUrl,
    input.height,
    LINEUP_CAPTION_HEIGHT,
    buildCaptionBar({ productKode: input.kode, labels: input.labels }),
  );
}

export interface PrintTools {
  store: (source: string, setId: string, id: string) => Promise<StoredImage>;
  /** Draws a page of the collage's width and gives it back as a data address. */
  render: (node: VNode, height: number) => Promise<string>;
  sized: (url: string) => string;
  sizeOf?: (url: string) => Promise<PngSize | null>;
}

/** Makes one collage or lineup of another code again with this set's code on it. */
export async function print(db: SupabaseClient, raw: unknown, tools: PrintTools) {
  const input = (raw ?? {}) as Record<string, unknown>;
  const setId = requireId(input.setId, "Hasil fotonya nggak ketemu.");
  const sourceId = requireId(input.sourceId, "Kolase asalnya nggak ketemu.");
  const size = sizeText(input.size);

  const [setRes, genRes] = await Promise.all([
    db
      .from("ai_generation_sets")
      .select("id, product_kode, lineup_color_refs, lineup_color_order")
      .eq("id", setId)
      .maybeSingle(),
    db
      .from("ai_generations")
      .select(
        "id, image_role, status, output_image_url, variant_product_images, ai_generation_sets(lineup_color_refs)",
      )
      .eq("id", sourceId)
      .maybeSingle(),
  ]);
  if (setRes.error) throw new Error(setRes.error.message);
  if (genRes.error) throw new Error(genRes.error.message);
  const set = setRes.data as Pick<
    SetRow,
    "id" | "product_kode" | "lineup_color_refs" | "lineup_color_order"
  > | null;
  const source = genRes.data as unknown as {
    image_role: string;
    status: string;
    output_image_url: string | null;
    variant_product_images: { style?: string } | null;
    ai_generation_sets: Pick<SetRow, "lineup_color_refs"> | null;
  } | null;
  if (!set?.product_kode) throw new Error("Hasil fotonya nggak ketemu.");
  const url = source?.output_image_url;
  if (!source || !url || source.status !== "completed") {
    throw new Error("Kolase asalnya nggak ketemu.");
  }

  const png = await (tools.sizeOf ?? fetchPngSize)(url);
  const kode = set.product_kode;
  let page: { node: VNode; height: number } | null;
  if (source.image_role === "kolase_pilihan") {
    const height = collageHeightWithStrip(png);
    page = height
      ? { height, node: relabelCollage({ imageUrl: tools.sized(url), height, kode, size }) }
      : null;
  } else if (source.image_role === "kolase_warna") {
    const labels = orderedLabels(set.lineup_color_refs, set.lineup_color_order);
    const wanted = source.ai_generation_sets ? lineupNames(source.ai_generation_sets).length : 0;
    if (labels.length === 0 || labels.length !== wanted) {
      throw new Error(`Jejer warnanya punya warna yang nggak ada di ${kode}, jadi nggak dipakai.`);
    }
    if (png?.width !== COLLAGE_WIDTH) throw new Error(REMAKE);
    const { height } = png;
    page = { height, node: relabelLineup({ imageUrl: tools.sized(url), height, kode, labels }) };
  } else {
    throw new Error("Foto ini bukan kolase.");
  }

  let picture = url;
  if (page) {
    try {
      picture = await tools.render(page.node, page.height);
    } catch {
      throw new Error("Kolasenya gagal dibikin ulang. Bikin lagi dari tab Kolase.");
    }
  }
  const id = crypto.randomUUID();
  const stored = await tools.store(picture, setId, id);
  if (stored.imageUrl === picture) throw new Error("Kolasenya gagal disimpan. Coba lagi.");
  const { error } = await db.from("ai_generations").insert({
    id,
    generation_set_id: setId,
    image_role: source.image_role,
    status: "completed",
    output_image_url: stored.imageUrl,
    output_thumb_url: stored.thumbUrl,
    variant_product_images: source.variant_product_images?.style
      ? { style: source.variant_product_images.style }
      : null,
    has_stage2: true,
    cost: 0,
    generation_time_ms: 0,
  });
  if (error) throw new Error("Kolasenya gagal disimpan. Coba lagi.");
  return { generationId: id };
}
