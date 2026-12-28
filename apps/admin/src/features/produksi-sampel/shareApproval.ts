import { cldUrl } from "@deera/shared/lib/cloudinary";
import type { Sampel } from "./schema";
import { planTitle } from "./utils";

export async function shareForApproval(sampel: Sampel): Promise<void> {
  const text = [
    `Sampel *${planTitle(sampel)}* udah jadi.`,
    "",
    "Balas salah satu ya:",
    "Terima, lanjut dipotong",
    "Tahan, tunggu dulu",
    "Tolak, tulis alasannya",
  ].join("\n");
  const files: File[] = [];
  for (const url of (sampel.foto ?? []).slice(0, 2)) {
    try {
      const blob = await (await fetch(cldUrl(url, { width: 800 }))).blob();
      const ext = blob.type.includes("png") ? "png" : "jpg";
      files.push(new File([blob], `sampel-${files.length + 1}.${ext}`, { type: blob.type }));
    } catch {}
  }
  if (files.length > 0 && navigator.canShare?.({ files })) {
    await navigator.share({ title: "Persetujuan sampel", text, files });
  } else if (navigator.share) {
    await navigator.share({ title: "Persetujuan sampel", text });
  } else {
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  }
}
