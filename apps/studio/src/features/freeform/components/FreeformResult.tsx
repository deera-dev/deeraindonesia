import { Button } from "@deera/shared/components/aurum";
import { Download, Loader2 } from "lucide-react";
import { downloadImage } from "../../../shared/lib/download";
import { downloadName, type FreeformPoll } from "../hooks";

export function FreeformResult({
  result,
  error,
  onReusePhoto,
}: {
  result: FreeformPoll | null;
  error: unknown;
  onReusePhoto: (url: string) => void;
}) {
  let body: React.ReactNode;
  if (error) {
    body = (
      <p className="text-base text-aurum-danger">
        Status gambar gagal dicek. Muat ulang halaman ini.
      </p>
    );
  } else if (!result || result.status === "processing") {
    body = (
      <div className="flex flex-col items-center gap-3 py-12 text-aurum-text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-aurum-accent-hover" />
        <p className="text-sm">Gambar sedang dibuat, biasanya 20 sampai 60 detik.</p>
      </div>
    );
  } else if (result.status === "failed") {
    body = (
      <p className="text-base text-aurum-danger">
        Gambar gagal dibuat. {result.error_message ?? "Coba generate lagi."}
      </p>
    );
  } else {
    const url = result.output_image_url;
    body = (
      <>
        <img
          src={url ?? ""}
          alt="Hasil generate"
          className="max-h-[70dvh] w-full rounded-[18px] object-contain"
        />
        {url && (
          <div className="mt-3 flex gap-2">
            <Button
              variant="highlight"
              className="flex-1"
              onClick={() => downloadImage(url, downloadName(result.id))}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Unduh
            </Button>
            <Button variant="outline" className="flex-1" onClick={() => onReusePhoto(url)}>
              Jadikan Referensi
            </Button>
          </div>
        )}
      </>
    );
  }
  return (
    <section aria-label="Hasil" className="rounded-[22px] bg-aurum-surface p-3.5">
      {body}
    </section>
  );
}
