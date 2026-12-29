import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadImage } from "./download";

afterEach(() => vi.restoreAllMocks());

describe("downloadImage", () => {
  it("saves the image under the given file name", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      blob: async () => new Blob(["x"]),
    } as never);
    URL.createObjectURL = vi.fn(() => "blob:1");
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await downloadImage("https://img/a.jpg", "D-07-utama.jpg");
    expect(click).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:1");
  });

  it("opens the image in a new tab when the download fails", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("cors"));
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    await downloadImage("https://img/a.jpg", "a.jpg");
    expect(open).toHaveBeenCalledWith("https://img/a.jpg", "_blank", "noopener,noreferrer");
  });
});
