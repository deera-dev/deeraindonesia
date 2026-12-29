import { beforeEach, describe, expect, it, vi } from "vitest";

const mockUpload = vi.hoisted(() => vi.fn());

vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));
vi.mock("@deera/shared/lib/mediaUpload", () => ({
  uploadMedia: mockUpload,
  friendlyMediaErrorMessage: () => "Upload gagal. Periksa koneksi internet Anda dan coba lagi.",
}));

import { supabase } from "@deera/shared/lib/supabase";
import { fetchBrandPin, replaceBrandPin } from "./api";

beforeEach(() => vi.clearAllMocks());

describe("brand pin", () => {
  it("reads the current pin", async () => {
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: { data: { url: "https://res/pin.jpg" } },
      error: null,
    });
    expect(await fetchBrandPin()).toEqual({ url: "https://res/pin.jpg" });
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-image", {
      body: { action: "brandPin", input: {} },
    });
  });

  it("uploads the photo then replaces the pin", async () => {
    mockUpload.mockResolvedValueOnce({ url: "https://res/new.jpg" });
    vi.mocked(supabase.functions.invoke).mockResolvedValueOnce({
      data: { data: { url: "https://res/pin-v2.jpg" } },
      error: null,
    });
    const file = new File(["x"], "pin.jpg", { type: "image/jpeg" });
    expect(await replaceBrandPin(file)).toEqual({ url: "https://res/pin-v2.jpg" });
    expect(mockUpload).toHaveBeenCalledWith(file, { kind: "image" });
    expect(supabase.functions.invoke).toHaveBeenCalledWith("studio-ai-image", {
      body: { action: "setBrandPin", input: { imageUrl: "https://res/new.jpg" } },
    });
  });

  it("explains a failed upload without calling the server", async () => {
    mockUpload.mockRejectedValueOnce(new Error("network"));
    await expect(replaceBrandPin(new File(["x"], "pin.jpg"))).rejects.toThrow("Upload gagal");
    expect(supabase.functions.invoke).not.toHaveBeenCalled();
  });
});
