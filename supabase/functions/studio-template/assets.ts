export interface TemplateFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 600;
  style: "normal";
}

export interface TemplateAssets {
  fonts: TemplateFont[];
  topBadgeDataUri: string;
}

export type ReadAsset = (fileName: string) => Promise<Uint8Array>;

export const FONT_FILES: { file: string; name: string; weight: 400 | 600 }[] = [
  { file: "Poppins-Regular.ttf", name: "Poppins", weight: 400 },
  { file: "Poppins-SemiBold.ttf", name: "Poppins", weight: 600 },
];
export const TOP_BADGE_FILE = "brand-top-badge.png";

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

export async function loadTemplateAssets(read: ReadAsset): Promise<TemplateAssets> {
  const [badge, ...fontBytes] = await Promise.all([
    read(TOP_BADGE_FILE),
    ...FONT_FILES.map((f) => read(f.file)),
  ]);
  return {
    topBadgeDataUri: `data:image/png;base64,${toBase64(badge)}`,
    fonts: FONT_FILES.map((f, i) => ({
      name: f.name,
      data: toArrayBuffer(fontBytes[i]),
      weight: f.weight,
      style: "normal",
    })),
  };
}
