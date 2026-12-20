import { useMemo } from "react";
import { buildSuratJalanData } from "./utils";
import { drawSuratJalan } from "./pdf";

export function useSuratJalan(sale) {
  return useMemo(() => buildSuratJalanData(sale), [sale]);
}

export async function createSuratJalanPdf(data) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "portrait" });
  return drawSuratJalan(doc, data);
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
