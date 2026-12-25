import {
  downloadSuratJalanPdf,
  SURAT_JALAN_LOGOS,
  shareSuratJalanPdf,
} from "@deera/shared/lib/suratJalanPdf";
import { useMemo } from "react";
import { buildSuratJalanSpec } from "./pdf";
import type { SuratJalanData, SuratJalanSale } from "./schema";
import { buildSuratJalanData } from "./utils";

export const suratJalanLogoUrls = {
  mark: SURAT_JALAN_LOGOS.mark.src,
  word: SURAT_JALAN_LOGOS.word.src,
};

export function useSuratJalan(sale: SuratJalanSale | null | undefined) {
  return useMemo(() => buildSuratJalanData(sale), [sale]);
}

export function downloadSuratJalan(data: SuratJalanData) {
  return downloadSuratJalanPdf(buildSuratJalanSpec(data), data.fileName);
}

export function shareSuratJalan(data: SuratJalanData) {
  const text = `Surat Jalan ${data.no}${data.buyer ? `\n${data.buyer}` : ""}\nTotal: ${data.total} pcs`;
  return shareSuratJalanPdf(buildSuratJalanSpec(data), data.fileName, text);
}
