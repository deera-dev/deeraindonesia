import type { Product } from "@deera/shared/features/products/schema";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useSelection } from "@deera/shared/hooks/useSelection";
import type { KolaseByKode } from "./api";
import { useBulkDownload } from "./useBulkDownload";
import { useBulkShare } from "./useBulkShare";

/** Ticking many products on the grid, then sharing or downloading them. */
export function useSelectMode(
  products: Product[],
  kolaseByKode: KolaseByKode,
  on: boolean,
  setOn: (on: boolean) => void,
) {
  const selection = useSelection();
  const stop = () => {
    setOn(false);
    selection.clear();
  };
  const { share, sending } = useBulkShare(kolaseByKode, stop);
  const { download, exporting, progress, exportKode, stage } = useBulkDownload(kolaseByKode, stop);
  const busy = sending || exporting;
  useBackButtonClose(on, () => !busy && stop());

  const picked = products.filter((p) => selection.has(p.kode));

  return {
    on,
    start: () => setOn(true),
    stop,
    selection,
    count: picked.length,
    busy,
    sending,
    exporting,
    progress,
    exportKode,
    stage,
    share: () => share(picked),
    download: () => download(picked),
  };
}

export type SelectMode = ReturnType<typeof useSelectMode>;
