import { describe, expect, it } from "vitest";
import {
  listPrevious,
  markPrevious,
  nextFileName,
  type PhotoRow,
  planRestore,
  readPrevious,
  restoreUpdate,
} from "./previous-photo.ts";

const cloud = (file: string, version = 1) =>
  `https://res.cloudinary.com/c/image/upload/v${version}/deera/studio/generations/s/${file}.png`;
const photo = (changes: Partial<PhotoRow> = {}): PhotoRow => ({
  id: "g1",
  image_role: "utama",
  status: "completed",
  output_image_url: cloud("g1-2"),
  vto_image_url: markPrevious(cloud("g1")),
  ...changes,
});

describe("nextFileName", () => {
  it("never writes over the picture on show", () => {
    expect(nextFileName("g1", null)).toBe("g1");
    expect(nextFileName("g1", cloud("g1", 5))).toBe("g1-2");
    expect(nextFileName("g1", cloud("g1-2"))).toBe("g1");
    expect(nextFileName("g1", "https://old.r2.dev/x/abc.png")).toBe("g1");
    expect(nextFileName("g1", "https://fal.media/files/a/b.png?x=1")).toBe("g1");
  });
});

describe("the earlier picture", () => {
  it("ignores an address the old pipeline left in the column", () => {
    expect(readPrevious("https://fal.media/vto.png")).toBeNull();
    expect(readPrevious(null)).toBeNull();
    expect(readPrevious(markPrevious(cloud("g1")))).toBe(cloud("g1"));
  });

  it("is offered for finished photos that have one", () => {
    expect(listPrevious([photo(), photo({ id: "g2", vto_image_url: null })])).toEqual([
      {
        generationId: "g1",
        imageUrl: cloud("g1"),
        thumbUrl: expect.stringContaining("/image/upload/c_limit"),
      },
    ]);
    expect(planRestore(photo({ status: "processing" }))).toBeNull();
  });

  it("swaps, so the newer one can come back too", () => {
    const now = photo();
    const back = { ...now, ...restoreUpdate(now, planRestore(now)!) } as PhotoRow;
    expect(back.output_image_url).toBe(cloud("g1"));
    expect(readPrevious(back.vto_image_url)).toBe(cloud("g1-2"));
    const again = { ...back, ...restoreUpdate(back, planRestore(back)!) } as PhotoRow;
    expect(again.output_image_url).toBe(cloud("g1-2"));
    expect(nextFileName("g1", back.output_image_url)).toBe("g1-2");
  });

  it("puts a photo back after a failed redo without touching the kept one", () => {
    const failed = photo({ status: "failed" });
    const step = planRestore(failed)!;
    expect(step).toEqual({ kind: "undo-failure", url: cloud("g1-2") });
    expect(restoreUpdate(failed, step)).toEqual({ status: "completed", error_message: null });
    expect(planRestore(photo({ status: "failed", output_image_url: null }))).toBeNull();
  });
});
