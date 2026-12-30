import { Button } from "@deera/shared/components/aurum";
import { History, RefreshCw } from "lucide-react";

/** What can be done with a photo, in words right under it. An action left out isn't possible now. */
export function PhotoActions({
  label,
  onFix,
  onPrevious,
  onVideo,
  onDownload,
  onDelete,
}: {
  label: string;
  onFix?: () => void;
  onPrevious?: () => void;
  onVideo?: () => void;
  onDownload?: () => void;
  onDelete?: () => void;
}) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {onFix && (
        <Button
          size="sm"
          variant="outline"
          className="w-full !gap-1.5 !px-2"
          aria-label={`Generate Ulang ${label}`}
          onClick={onFix}
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Generate Ulang
        </Button>
      )}
      {onPrevious && (
        <Button
          size="sm"
          variant="outline"
          className="w-full !gap-1.5 !px-2"
          aria-label={`Versi Sebelumnya ${label}`}
          onClick={onPrevious}
        >
          <History className="h-4 w-4" aria-hidden="true" />
          Versi Sebelumnya
        </Button>
      )}
      {onVideo && (
        <Button
          size="sm"
          variant="outline"
          className="w-full !px-2"
          aria-label={`Buka Video ${label}`}
          onClick={onVideo}
        >
          Buka Video
        </Button>
      )}
      {onDownload && (
        <Button
          size="sm"
          variant="outline"
          className="flex-1 !px-2"
          aria-label={`Unduh ${label}`}
          onClick={onDownload}
        >
          Unduh
        </Button>
      )}
      {onDelete && (
        <Button
          size="sm"
          variant="danger"
          className="flex-1 !px-2"
          aria-label={`Hapus ${label}`}
          onClick={onDelete}
        >
          Hapus
        </Button>
      )}
    </div>
  );
}
