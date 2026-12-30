import { z } from "zod";
import { invokeAction } from "../../shared/lib/edgeFunction";
import {
  type CopyResult,
  copyResultSchema,
  type ReuseInput,
  type SourcesResponse,
  sourcesResponseSchema,
  type TargetsResponse,
  targetsResponseSchema,
} from "./schema";

const FUNCTION = "studio-reuse";

export function fetchSources(kode: string, search: string): Promise<SourcesResponse> {
  return invokeAction(
    FUNCTION,
    "sources",
    { kode, search },
    sourcesResponseSchema,
    "Foto dari kode lain gagal dimuat. Coba lagi.",
  );
}

export function fetchTargets(setId: string, search: string): Promise<TargetsResponse> {
  return invokeAction(
    FUNCTION,
    "targets",
    { setId, search },
    targetsResponseSchema,
    "Daftar kode gagal dimuat. Coba lagi.",
  );
}

export function copyPhotos(input: Omit<ReuseInput, "prints" | "size">): Promise<CopyResult> {
  return invokeAction(
    FUNCTION,
    "copy",
    input,
    copyResultSchema,
    "Fotonya gagal disalin. Coba lagi.",
  );
}

export function remakePrint(input: { setId: string; sourceId: string; size: string }) {
  return invokeAction(
    FUNCTION,
    "print",
    input,
    z.object({ generationId: z.string() }),
    "Kolasenya gagal dibikin ulang. Bikin lagi dari tab Kolase.",
  );
}

/**
 * Copies the photos, then makes the collages again one by one, since each takes the server a while.
 * A collage that fails doesn't undo the photos.
 */
export async function reusePhotos(
  input: ReuseInput,
  onPrint?: (done: number) => void,
): Promise<{ setId: string; failedPrints: number }> {
  const { prints, size, ...rest } = input;
  const { setId } = await copyPhotos(rest);
  let failedPrints = 0;
  for (const [i, sourceId] of prints.entries()) {
    onPrint?.(i);
    try {
      await remakePrint({ setId, sourceId, size });
    } catch {
      failedPrints += 1;
    }
  }
  return { setId, failedPrints };
}
