import {
  downloadSuratJalanPdf,
  SURAT_JALAN_LOGOS,
  shareSuratJalanPdf,
} from "@deera/shared/lib/suratJalanPdf";
import { useMemo } from "react";
import { useTransferDraftStore } from "./store";
import {
  buildTransferSuratJalan,
  buildTransferSuratJalanSpec,
  type TransferSuratJalanView,
  transferShareText,
} from "./utils";

export type { TransferSuratJalanView };

export function readTransferDraft() {
  return useTransferDraftStore.getState();
}

export function useTransferDraftActions() {
  const save = useTransferDraftStore((s) => s.save);
  const clear = useTransferDraftStore((s) => s.clear);
  return { saveDraft: save, clearDraft: clear };
}

export function useTransferSuratJalan(
  transfer: Parameters<typeof buildTransferSuratJalan>[0] | null | undefined,
  products: { kode: string }[] | null | undefined,
): TransferSuratJalanView | null {
  const kodeOrderIndex = useMemo(() => {
    const map = new Map<string, number>();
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

export function downloadTransferSuratJalan(view: TransferSuratJalanView) {
  return downloadSuratJalanPdf(buildTransferSuratJalanSpec(view), view.fileName);
}

export function shareTransferSuratJalan(view: TransferSuratJalanView) {
  return shareSuratJalanPdf(
    buildTransferSuratJalanSpec(view),
    view.fileName,
    transferShareText(view),
  );
}
