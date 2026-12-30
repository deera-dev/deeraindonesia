import { thumbUrlFor } from "./storage.ts";

/**
 * A photo that is made again keeps the picture it had, one step back. Each photo has two files in
 * Cloudinary and a new result goes into the one that isn't on show, so nothing is overwritten that
 * can still be brought back, and storage stays at two files per photo.
 *
 * The address of the earlier picture is kept in `ai_generations.vto_image_url`. That column belonged
 * to a pipeline that no longer exists and has been empty since, so this needs no database change.
 * The mark tells an earlier picture apart from an address that pipeline may have left behind.
 */
export const PREVIOUS_COLUMN = "vto_image_url";
const MARK = "#previous";

export interface PhotoRow {
  id: string;
  image_role: string;
  status: string;
  output_image_url: string | null;
  vto_image_url: string | null;
}

export function markPrevious(url: string): string {
  return `${url}${MARK}`;
}

export function readPrevious(value: string | null | undefined): string | null {
  return value?.endsWith(MARK) ? value.slice(0, -MARK.length) || null : null;
}

/** The Cloudinary name for a new result: never the file of the picture that is on show now. */
export function nextFileName(generationId: string, currentUrl: string | null): string {
  const file = currentUrl
    ?.split(/[?#]/)[0]
    ?.split("/")
    .at(-1)
    ?.replace(/\.\w+$/, "");
  return file === generationId ? `${generationId}-2` : generationId;
}

export type RestoreStep =
  /** The last redo failed, and the picture from before it is still there. */
  { kind: "undo-failure"; url: string } | { kind: "swap"; url: string };

/** What bringing back the earlier picture would do, or null when there is none. */
export function planRestore(gen: PhotoRow): RestoreStep | null {
  if (gen.status === "failed" && gen.output_image_url) {
    return { kind: "undo-failure", url: gen.output_image_url };
  }
  const previous = readPrevious(gen.vto_image_url);
  if (gen.status !== "completed" || !gen.output_image_url || !previous) return null;
  return { kind: "swap", url: previous };
}

export interface PreviousPhoto {
  generationId: string;
  imageUrl: string;
  thumbUrl: string | null;
}

export function listPrevious(gens: PhotoRow[]): PreviousPhoto[] {
  return gens.flatMap((gen) => {
    const step = planRestore(gen);
    return step
      ? [{ generationId: gen.id, imageUrl: step.url, thumbUrl: thumbUrlFor(step.url) }]
      : [];
  });
}

/** The change to the photo's row. A swap keeps the picture on show now as the earlier one. */
export function restoreUpdate(gen: PhotoRow, step: RestoreStep): Record<string, unknown> {
  if (step.kind === "undo-failure") return { status: "completed", error_message: null };
  return {
    output_image_url: step.url,
    output_thumb_url: thumbUrlFor(step.url),
    [PREVIOUS_COLUMN]: markPrevious(gen.output_image_url as string),
  };
}
