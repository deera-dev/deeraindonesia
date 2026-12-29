import { Button, Modal } from "@deera/shared/components/aurum";
import SuratJalanPreview from "@deera/shared/components/SuratJalanPreview";
import { toast } from "@deera/shared/features/toast/hooks";
import {
  downloadSuratJalanPdf,
  type SuratJalanSpec,
  shareSuratJalanPdf,
} from "@deera/shared/lib/suratJalanPdf";
import { useEffect, useState } from "react";

function toFileName(name: string, fallback: string): string {
  return name.replace(/[^A-Za-z0-9 ._-]+/g, "").trim() || fallback;
}

/** A printed document of a shipment: the paper, and one button to share it. */
export default function PdfModal({
  title,
  kirimNo,
  spec,
  docName,
  fallbackName,
  shareText,
  shareTitle,
  failMessage,
  onClose,
}: {
  title: string;
  kirimNo: string;
  spec: SuratJalanSpec;
  docName: string;
  fallbackName: string;
  shareText: string;
  shareTitle?: string;
  failMessage: string;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const fname = `${toFileName(docName, fallbackName)}.pdf`;

  useEffect(() => {
    const prevTitle = document.title;
    document.title = docName;
    return () => {
      document.title = prevTitle;
    };
  }, [docName]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    try {
      await action();
    } catch (err) {
      toast.error(failMessage);
      console.error(`${title} gagal:`, err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      closeOnBack
      compact
      size="wide"
      title={title}
      subtitle={kirimNo}
      onClose={onClose}
      footer={
        <>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => void run(() => downloadSuratJalanPdf(spec, fname))}
          >
            Unduh PDF
          </Button>
          <Button
            className="flex-1"
            loading={busy}
            onClick={() =>
              void run(() =>
                shareTitle
                  ? shareSuratJalanPdf(spec, fname, shareText, shareTitle)
                  : shareSuratJalanPdf(spec, fname, shareText),
              )
            }
          >
            Bagikan PDF
          </Button>
        </>
      }
    >
      <div
        data-testid="pdf-body"
        className="max-h-[68dvh] overflow-y-auto [scrollbar-gutter:stable] rounded-2xl bg-white"
      >
        <SuratJalanPreview spec={spec} />
      </div>
    </Modal>
  );
}
