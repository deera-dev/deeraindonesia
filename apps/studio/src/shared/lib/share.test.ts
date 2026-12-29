import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { canSharePhotos, sharePhotos } from "./share";

const share = vi.fn();
const canShare = vi.fn(() => true);

beforeEach(() => {
  share.mockReset();
  canShare.mockReturnValue(true);
  Object.assign(navigator, { share, canShare });
  vi.spyOn(globalThis, "fetch").mockResolvedValue({
    ok: true,
    blob: async () => new Blob(["x"], { type: "image/jpeg" }),
  } as never);
});
afterEach(() => {
  vi.restoreAllMocks();
  Object.assign(navigator, { share: undefined, canShare: undefined });
});

describe("sharePhotos", () => {
  it("shares every photo as a file with the text", async () => {
    expect(canSharePhotos()).toBe(true);
    expect(await sharePhotos(["https://img/a", "https://img/b"], "Halo", "D-01")).toBe("shared");
    const { files, text } = share.mock.calls[0][0];
    expect(files.map((f: File) => f.name)).toEqual(["D-01-1.jpg", "D-01-2.jpg"]);
    expect(text).toBe("Halo");
  });

  it("tells a closed share sheet apart from a failure", async () => {
    share.mockRejectedValueOnce(Object.assign(new Error("x"), { name: "AbortError" }));
    expect(await sharePhotos(["https://img/a"], "", "D-01")).toBe("cancelled");
    share.mockRejectedValueOnce(new Error("NotAllowed"));
    expect(await sharePhotos(["https://img/a"], "", "D-01")).toBe("failed");
    canShare.mockReturnValue(false);
    expect(await sharePhotos(["https://img/a"], "", "D-01")).toBe("failed");
  });
});
