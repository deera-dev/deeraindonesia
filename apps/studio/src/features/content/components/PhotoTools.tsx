import { ImagePlus, Wand2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../shared/components/ui/Button";
import { type ProductOption, posterColors } from "../hooks";
import { MarketingPhotoPanel } from "./MarketingPhotoPanel";
import { PosterPanel } from "./PosterPanel";

export function PhotoTools({
  product,
  photos,
  theme,
  notes,
  onPoster,
  onMarketing,
}: {
  product: ProductOption;
  photos: string[];
  theme: string;
  notes: string;
  onPoster: (url: string) => void;
  onMarketing: (sourceUrl: string, newUrl: string) => void;
}) {
  const [tool, setTool] = useState<"poster" | "marketing" | null>(null);

  if (tool === "poster" && photos[0]) {
    return (
      <PosterPanel
        photoUrl={photos[0]}
        productKode={product.kode}
        colors={posterColors(product)}
        theme={theme}
        notes={notes}
        onUse={(url) => {
          onPoster(url);
          setTool(null);
        }}
        onClose={() => setTool(null)}
      />
    );
  }

  if (tool === "marketing" && photos.length > 0) {
    return (
      <MarketingPhotoPanel
        photos={photos}
        productKode={product.kode}
        theme={theme}
        notes={notes}
        onUse={onMarketing}
        onClose={() => setTool(null)}
      />
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={photos.length === 0}
        onClick={() => setTool("poster")}
      >
        <ImagePlus className="h-4 w-4" />
        Buat Poster dari Foto
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={photos.length === 0}
        onClick={() => setTool("marketing")}
      >
        <Wand2 className="h-4 w-4" />
        Foto Marketing AI
      </Button>
    </div>
  );
}
