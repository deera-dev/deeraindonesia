import { Button } from "@deera/shared/components/aurum";
import { ImagePlus, Users, Wand2 } from "lucide-react";
import { useState } from "react";
import { type ProductOption, posterColors } from "../hooks";
import { GroupComboPanel } from "./GroupComboPanel";
import { MarketingPhotoPanel } from "./MarketingPhotoPanel";
import { PosterPanel } from "./PosterPanel";

export function PhotoTools({
  product,
  photos,
  theme,
  notes,
  onPoster,
  onMarketing,
  onCombo,
}: {
  product: ProductOption;
  photos: string[];
  theme: string;
  notes: string;
  onPoster: (url: string) => void;
  onMarketing: (sourceUrl: string, newUrl: string) => void;
  onCombo: (url: string) => void;
}) {
  const [tool, setTool] = useState<"poster" | "marketing" | "combo" | null>(null);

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

  if (tool === "combo") {
    return (
      <GroupComboPanel
        mainProduct={product}
        theme={theme}
        notes={notes}
        onUse={onCombo}
        onClose={() => setTool(null)}
      />
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="!h-16 !flex-col !gap-1 !px-1"
        disabled={photos.length === 0}
        onClick={() => setTool("poster")}
      >
        <ImagePlus className="h-4 w-4" />
        Poster
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="!h-16 !flex-col !gap-1 !px-1"
        disabled={photos.length === 0}
        onClick={() => setTool("marketing")}
      >
        <Wand2 className="h-4 w-4" />
        Marketing
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="!h-16 !flex-col !gap-1 !px-1"
        onClick={() => setTool("combo")}
      >
        <Users className="h-4 w-4" />
        Gabungan
      </Button>
    </div>
  );
}
