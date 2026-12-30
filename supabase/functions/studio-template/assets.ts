export interface TemplateFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 600 | 700;
  style: "normal";
}

export interface TemplateAssets {
  fonts: TemplateFont[];
  topBadgeDataUri: string;
  logoDataUri: string;
}

export type ReadAsset = (fileName: string) => Promise<Uint8Array>;

export const FONT_FILES: { file: string; name: string; weight: 400 | 600 | 700 }[] = [
  { file: "Poppins-Regular.ttf", name: "Poppins", weight: 400 },
  { file: "Poppins-SemiBold.ttf", name: "Poppins", weight: 600 },
  { file: "Fraunces-SemiBold.ttf", name: "Fraunces", weight: 600 },
  { file: "Fraunces-Bold.ttf", name: "Fraunces", weight: 700 },
  { file: "AlexBrush-Regular.ttf", name: "AlexBrush", weight: 400 },
];
export const TOP_BADGE_FILE = "brand-top-badge.png";
export const LOGO_FILE = "logo-mark.png";
export const ASSET_BASE_URL =
  "https://raw.githubusercontent.com/deera-dev/deeraindonesia/98a70459f3290986003c3eb73acf0417e5500679/supabase/functions/studio-template/assets";

export function assetUrl(file: string): string {
  return `${ASSET_BASE_URL}/${file}`;
}

export function fetchAsset(fetchFn: typeof fetch = fetch): ReadAsset {
  return async (file) => {
    const res = await fetchFn(assetUrl(file));
    if (!res.ok) {
      throw new Error(`Font atau logo template gagal diambil (${res.status}). Coba lagi sebentar.`);
    }
    return new Uint8Array(await res.arrayBuffer());
  };
}

export function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export async function loadFonts(read: ReadAsset): Promise<TemplateFont[]> {
  return Promise.all(
    FONT_FILES.map(async (f) => ({
      name: f.name,
      data: toArrayBuffer(await read(f.file)),
      weight: f.weight,
      style: "normal" as const,
    })),
  );
}

export async function loadTemplateAssets(read: ReadAsset): Promise<TemplateAssets> {
  const [badge, logo, fonts] = await Promise.all([
    read(TOP_BADGE_FILE),
    read(LOGO_FILE),
    loadFonts(read),
  ]);
  return {
    topBadgeDataUri: `data:image/png;base64,${toBase64(badge)}`,
    logoDataUri: `data:image/png;base64,${toBase64(logo)}`,
    fonts,
  };
}
