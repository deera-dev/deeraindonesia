import { useMemo } from "react";
import { buildSuratJalanData } from "./utils";
import { drawSuratJalan } from "./pdf";

const LOGOS = {
  mark: { src: "/logo-sj.png", width: 171, height: 240 },
  word: { src: "/logo-deera-sj.png", width: 720, height: 262 },
};

export function useSuratJalan(sale) {
  return useMemo(() => buildSuratJalanData(sale), [sale]);
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function loadLogo({ src, width, height }) {
  try {
    const res = await fetch(src);
    if (!res.ok) return null;
    return { dataUrl: await blobToDataUrl(await res.blob()), width, height };
  } catch {
    return null;
  }
}

export async function loadLogos() {
  const [mark, word] = await Promise.all([loadLogo(LOGOS.mark), loadLogo(LOGOS.word)]);
  return { mark, word };
}

export async function createSuratJalanPdf(data) {
  const [{ jsPDF }, logos] = await Promise.all([import("jspdf"), loadLogos()]);
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
  return drawSuratJalan(doc, data, logos);
}

export async function downloadSuratJalan(data) {
  const doc = await createSuratJalanPdf(data);
  doc.save(data.fileName);
  return "downloaded";
}

export async function shareSuratJalan(data) {
  const doc = await createSuratJalanPdf(data);
  const blob = doc.output("blob");
  const file = new File([blob], data.fileName, { type: "application/pdf" });
  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: `Surat Jalan ${data.no}`,
        text: `Surat Jalan ${data.no}${data.buyer ? `\n${data.buyer}` : ""}\nTotal: ${data.total} pcs`,
      });
      return "shared";
    } catch (err) {
      if (err?.name === "AbortError") return "aborted";
      throw err;
    }
  }
  doc.save(data.fileName);
  return "downloaded";
}
