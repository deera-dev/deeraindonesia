import { useMemo } from "react";
import {
  SURAT_JALAN_LOGOS,
  downloadSuratJalanPdf,
  shareSuratJalanPdf,
} from "@deera/shared/lib/suratJalanPdf";
import { buildSuratJalanData } from "./utils";
import { buildSuratJalanSpec } from "./pdf";

export const suratJalanLogoUrls = {
  mark: SURAT_JALAN_LOGOS.mark.src,
  word: SURAT_JALAN_LOGOS.word.src,
};

export function useSuratJalan(sale) {
  return useMemo(() => buildSuratJalanData(sale), [sale]);
}

export function downloadSuratJalan(data) {
  return downloadSuratJalanPdf(buildSuratJalanSpec(data), data.fileName);
}

export function shareSuratJalan(data) {
  const text = `Surat Jalan ${data.no}${data.buyer ? `\n${data.buyer}` : ""}\nTotal: ${data.total} pcs`;
  return shareSuratJalanPdf(buildSuratJalanSpec(data), data.fileName, text);
}
