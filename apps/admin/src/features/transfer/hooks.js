import { useMemo } from "react";
import {
  SURAT_JALAN_LOGOS,
  downloadSuratJalanPdf,
  shareSuratJalanPdf,
} from "@deera/shared/lib/suratJalanPdf";
import { useTransferDraftStore } from "./store";
import { buildTransferSuratJalan, buildTransferSuratJalanSpec, transferShareText } from "./utils";

export function readTransferDraft() {
  return useTransferDraftStore.getState();
}

export function useTransferDraftActions() {
  const save = useTransferDraftStore((s) => s.save);
  const clear = useTransferDraftStore((s) => s.clear);
  return { saveDraft: save, clearDraft: clear };
}

export function useTransferSuratJalan(transfer, products) {
  const kodeOrderIndex = useMemo(() => {
    const map = new Map();
    (products ?? []).forEach((p, i) => map.set(p.kode, i));
    return map;
  }, [products]);
  return useMemo(
    () => (transfer ? buildTransferSuratJalan(transfer, kodeOrderIndex) : null),
    [transfer, kodeOrderIndex],
  );
}

export const suratJalanLogoUrls = {
  mark: SURAT_JALAN_LOGOS.mark.src,
  word: SURAT_JALAN_LOGOS.word.src,
};

export function downloadTransferSuratJalan(view) {
  return downloadSuratJalanPdf(buildTransferSuratJalanSpec(view), view.fileName);
}

export function shareTransferSuratJalan(view) {
  return shareSuratJalanPdf(buildTransferSuratJalanSpec(view), view.fileName, transferShareText(view));
}
