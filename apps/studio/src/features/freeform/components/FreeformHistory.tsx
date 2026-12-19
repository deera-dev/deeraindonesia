import { Loader2 } from "lucide-react";
import { Card, CardBody, CardHeader, CardTitle } from "../../../shared/components/ui/Card";
import { useFreeformHistory } from "../hooks";

export function FreeformHistory({ onResume }: { onResume: (id: string) => void }) {
  const { items, loading, error } = useFreeformHistory();
  return (
    <Card>
      <CardHeader>
        <CardTitle>Riwayat</CardTitle>
      </CardHeader>
      <CardBody>
        {error ? (
          <p className="text-sm text-danger">Riwayat gagal dimuat. Coba muat ulang halaman.</p>
        ) : loading ? (
          <p className="text-sm text-text-faint">Memuat...</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-text-faint">Belum ada gambar yang pernah dibuat.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {items.map((item) => (
              <div
                key={item.id}
                title={
                  item.status === "failed" ? `Gagal: ${item.error_message ?? ""}` : item.prompt
                }
                className="h-24 w-24 overflow-hidden rounded-lg border border-border bg-surface-2"
              >
                {item.output_image_url ? (
                  <a href={item.output_image_url} target="_blank" rel="noopener noreferrer">
                    <img
                      src={item.output_thumb_url ?? item.output_image_url}
                      alt={item.prompt}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </a>
                ) : item.status === "failed" ? (
                  <span className="flex h-full items-center justify-center text-xs text-danger">
                    Gagal
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onResume(item.id)}
                    aria-label="Cek progres gambar ini"
                    className="flex h-full w-full flex-col items-center justify-center gap-1 text-[10px] text-text-faint hover:text-text"
                  >
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Cek progres
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
