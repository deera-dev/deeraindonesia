export type BackgroundMode = "auto" | "preset" | "ai_improvised";

export interface BackgroundPreset {
  id: string;
  name: string;
  prompt_fragment: string;
  mood_tags: string[];
  warna_affinity: string[];
  cocok_untuk_kategori: string[];
  last_used_at: string | null;
  use_count: number;
  reference_image_url: string | null;
}

export interface ComposeBackgroundInput {
  mode: BackgroundMode;
  productWarna?: string;
  productKategori?: string;
  presets: BackgroundPreset[];
  forcedPresetId?: string;
  random?: RandomFn;
  now?: number;
}

export interface ComposedBackground {
  source: "preset" | "ai_improvised";
  presetId?: string;
  description: string;
  referenceImageUrl?: string;
}

const MATERIALS = [
  "lantai marmer dengan urat emas",
  "dinding beludru bertekstur",
  "panel kayu jati ukir",
  "kaca patri bermotif",
  "tirai satin mengkilap",
  "lantai terakota mediterania",
  "ubin geometris bermotif Maroko",
  "dinding plester bertekstur",
  "lantai kayu parket natural",
  "dinding batu bata ekspos",
];

const MOODS = [
  "pencahayaan golden hour yang hangat",
  "cahaya lembut pagi hari menembus tirai",
  "pencahayaan dramatis ala butik malam hari",
  "cahaya alami menyebar lembut dari jendela besar",
  "cahaya senja keemasan dengan bayangan lembut",
  "pencahayaan studio soft-box yang bersih dan merata",
];

const SETTINGS = [
  "lounge butik mewah",
  "teras rumah bergaya mediterania",
  "taman dengan tanaman hijau rimbun",
  "kamar bertema pengantin klasik",
  "galeri seni minimalis",
  "courtyard riad bergaya Maroko",
  "rooftop kota saat senja",
  "kebun bunga pastel yang bermekaran",
  "cafe vintage bergaya Eropa",
  "halaman dengan pilar arsitektur megah",
];

export type RandomFn = () => number;

function pickRandom<T>(arr: T[], random: RandomFn): T {
  return arr[Math.floor(random() * arr.length)];
}

export function composeImprovised(random: RandomFn = Math.random): string {
  const material = pickRandom(MATERIALS, random);
  const mood = pickRandom(MOODS, random);
  const setting = pickRandom(SETTINGS, random);
  return `${setting} dengan ${material}, ${mood}`;
}

export function pickBestPreset(
  presets: BackgroundPreset[],
  productWarna?: string,
  productKategori?: string,
  now: number = Date.now(),
): BackgroundPreset | null {
  if (presets.length === 0) return null;

  const scored = presets.map((p) => {
    let score = 0;
    if (productWarna && p.warna_affinity.includes(productWarna)) score += 2;
    if (productKategori && p.cocok_untuk_kategori.includes(productKategori)) score += 2;
    if (p.last_used_at) {
      const hoursSinceUse = (now - new Date(p.last_used_at).getTime()) / 36e5;
      if (hoursSinceUse < 24) score -= 3;
    }
    return { preset: p, score };
  });

  scored.sort((a, b) => b.score - a.score || a.preset.use_count - b.preset.use_count);
  return scored[0].preset;
}

export function composeBackground(input: ComposeBackgroundInput): ComposedBackground {
  const random = input.random ?? Math.random;
  const now = input.now ?? Date.now();
  if (input.forcedPresetId) {
    const forced = input.presets.find((p) => p.id === input.forcedPresetId);
    if (forced) {
      return {
        source: "preset",
        presetId: forced.id,
        description: forced.prompt_fragment,
        referenceImageUrl: forced.reference_image_url ?? undefined,
      };
    }
  }

  if (input.mode === "preset") {
    const preset = pickBestPreset(input.presets, input.productWarna, input.productKategori, now);
    if (preset) {
      return {
        source: "preset",
        presetId: preset.id,
        description: preset.prompt_fragment,
        referenceImageUrl: preset.reference_image_url ?? undefined,
      };
    }
    return { source: "ai_improvised", description: composeImprovised(random) };
  }

  if (input.mode === "ai_improvised") {
    return { source: "ai_improvised", description: composeImprovised(random) };
  }

  const usePreset = random() < 0.6 && input.presets.length > 0;
  if (usePreset) {
    const preset = pickBestPreset(input.presets, input.productWarna, input.productKategori, now)!;
    return {
      source: "preset",
      presetId: preset.id,
      description: preset.prompt_fragment,
      referenceImageUrl: preset.reference_image_url ?? undefined,
    };
  }
  return { source: "ai_improvised", description: composeImprovised(random) };
}
