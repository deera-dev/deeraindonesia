import { describe, expect, it } from "vitest";
import { activeSection, isActivePage, NAV_SECTIONS } from "./navigation";

describe("NAV_SECTIONS", () => {
  it("has the 5 menus from the UX plan, in order", () => {
    expect(NAV_SECTIONS.map((s) => s.label)).toEqual([
      "Beranda",
      "Generate",
      "Hasil Foto",
      "Konten",
      "Bahan Foto",
    ]);
  });
});

describe("activeSection", () => {
  it("marks Beranda only on the home path", () => {
    expect(activeSection("/")?.label).toBe("Beranda");
    expect(activeSection("/hasil-foto")?.label).toBe("Hasil Foto");
    expect(activeSection("/hasil-foto/abc")?.label).toBe("Hasil Foto");
  });

  it("groups Generate Produk and Generate Bebas under Generate", () => {
    expect(activeSection("/generate")?.label).toBe("Generate");
    expect(activeSection("/generate-bebas")?.label).toBe("Generate");
  });

  it("groups Model, Pose and Gaya under Bahan Foto", () => {
    expect(activeSection("/models")?.label).toBe("Bahan Foto");
    expect(activeSection("/poses")?.label).toBe("Bahan Foto");
    expect(activeSection("/presets")?.label).toBe("Bahan Foto");
  });

  it("returns null for an unknown path", () => {
    expect(activeSection("/login")).toBeNull();
  });
});

describe("isActivePage", () => {
  it("does not treat /generate-bebas as /generate", () => {
    expect(isActivePage("/generate-bebas", "/generate")).toBe(false);
    expect(isActivePage("/generate-bebas", "/generate-bebas")).toBe(true);
  });
});
