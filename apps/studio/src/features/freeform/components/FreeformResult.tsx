import { Loader2 } from "lucide-react";
import { Card, CardBody, CardHeader, CardTitle } from "../../../shared/components/ui/Card";
import type { FreeformPoll } from "../hooks";

export function FreeformResult({ result, error }: { result: FreeformPoll | null; error: unknown }) {
  let body: React.ReactNode;
  if (error) {
    body = (
      <p className="text-sm text-aurum-danger">
        Status gambar gagal dicek. Muat ulang halaman ini.
      </p>
    );
  } else if (!result || result.status === "processing") {
    body = (
      <div className="flex flex-col items-center gap-3 py-12 text-aurum-text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-aurum-accent-hover" />
        <p className="text-xs">Gambar sedang dibuat, biasanya 20 sampai 60 detik.</p>
      </div>
    );
  } else if (result.status === "failed") {
    body = (
      <p className="text-sm text-aurum-danger">
        Gambar gagal dibuat. {result.error_message ?? "Coba generate lagi."}
      </p>
    );
  } else {
    body = (
      <a
        href={result.output_image_url ?? undefined}
        target="_blank"
        rel="noopener noreferrer"
        title="Buka ukuran penuh"
      >
        <img
          src={result.output_image_url ?? ""}
          alt="Hasil generate"
          className="w-full rounded-lg border border-aurum-border"
        />
      </a>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Hasil</CardTitle>
      </CardHeader>
      <CardBody>{body}</CardBody>
    </Card>
  );
}
