import { beforeEach, describe, expect, it } from "vitest";
import {
  useCatalogFilterStore,
  useCatalogScrollStore,
  useCatalogSearchStore,
  useCatalogViewStore,
  useGrosirInfoStore,
  useVisitUsModalStore,
} from "./store";

beforeEach(() => {
  localStorage.clear();
  useVisitUsModalStore.setState({ seen: false, lastShownDate: null, open: false });
  useCatalogSearchStore.setState({ open: false, query: "" });
  useCatalogFilterStore.setState({ open: false, status: null, bahan: null, ukuran: null });
  useCatalogScrollStore.setState({ lastActiveKode: null });
  useGrosirInfoStore.setState({ open: false });
});

describe("useVisitUsModalStore", () => {
  it("initOpen membuka jendela untuk pengunjung baru", () => {
    useVisitUsModalStore.getState().initOpen();
    expect(useVisitUsModalStore.getState().open).toBe(true);
  });

  it("initOpen tidak membuka jendela lagi setelah pernah ditutup", () => {
    useVisitUsModalStore.setState({ seen: true });
    useVisitUsModalStore.getState().initOpen();
    expect(useVisitUsModalStore.getState().open).toBe(false);
  });

  it("pengunjung lama (punya lastShownDate dari versi sebelumnya) dianggap sudah pernah lihat", () => {
    useVisitUsModalStore.setState({ lastShownDate: "2026-12-01" });
    useVisitUsModalStore.getState().initOpen();
    expect(useVisitUsModalStore.getState().open).toBe(false);
  });

  it("show() membuka jendela", () => {
    useVisitUsModalStore.getState().show();
    expect(useVisitUsModalStore.getState().open).toBe(true);
  });

  it("close() menutup jendela dan mencatat sudah dilihat", () => {
    useVisitUsModalStore.getState().show();
    useVisitUsModalStore.getState().close();
    const state = useVisitUsModalStore.getState();
    expect(state.open).toBe(false);
    expect(state.seen).toBe(true);
  });

  it("persist hanya menyimpan seen dan lastShownDate, bukan open", () => {
    useVisitUsModalStore.getState().show();
    useVisitUsModalStore.getState().close();
    const parsed = JSON.parse(localStorage.getItem("deera-catalog-visit-us") ?? "null");
    expect(parsed.state.seen).toBe(true);
    expect(parsed.state.open).toBeUndefined();
  });
});

describe("useCatalogSearchStore", () => {
  it("show() membuka modal pencarian", () => {
    useCatalogSearchStore.getState().show();
    expect(useCatalogSearchStore.getState().open).toBe(true);
  });

  it("setQuery() mengubah query", () => {
    useCatalogSearchStore.getState().setQuery("gamis dewi");
    expect(useCatalogSearchStore.getState().query).toBe("gamis dewi");
  });

  it("close() menutup modal DAN mereset query", () => {
    useCatalogSearchStore.getState().show();
    useCatalogSearchStore.getState().setQuery("gamis dewi");
    useCatalogSearchStore.getState().close();
    const state = useCatalogSearchStore.getState();
    expect(state.open).toBe(false);
    expect(state.query).toBe("");
  });
});

describe("useCatalogFilterStore", () => {
  it("show() membuka modal filter", () => {
    useCatalogFilterStore.getState().show();
    expect(useCatalogFilterStore.getState().open).toBe(true);
  });

  it("close() menutup modal TANPA mereset bahan/ukuran", () => {
    useCatalogFilterStore.setState({ open: true, bahan: "Ceruti" });
    useCatalogFilterStore.getState().close();
    const state = useCatalogFilterStore.getState();
    expect(state.open).toBe(false);
    expect(state.bahan).toBe("Ceruti");
  });

  it("setBahan() memilih bahan baru", () => {
    useCatalogFilterStore.getState().setBahan("Ceruti");
    expect(useCatalogFilterStore.getState().bahan).toBe("Ceruti");
  });

  it("setBahan() dengan bahan yang sama men-toggle (deselect)", () => {
    useCatalogFilterStore.setState({ bahan: "Ceruti" });
    useCatalogFilterStore.getState().setBahan("Ceruti");
    expect(useCatalogFilterStore.getState().bahan).toBeNull();
  });

  it("setUkuran() memilih ukuran baru & toggle deselect", () => {
    useCatalogFilterStore.getState().setUkuran("Midi");
    expect(useCatalogFilterStore.getState().ukuran).toBe("Midi");
    useCatalogFilterStore.getState().setUkuran("Midi");
    expect(useCatalogFilterStore.getState().ukuran).toBeNull();
  });

  it("reset() mengosongkan bahan & ukuran", () => {
    useCatalogFilterStore.setState({ bahan: "Ceruti", ukuran: "Midi" });
    useCatalogFilterStore.getState().reset();
    const state = useCatalogFilterStore.getState();
    expect(state.bahan).toBeNull();
    expect(state.ukuran).toBeNull();
  });
});

describe("useCatalogScrollStore", () => {
  it("lastActiveKode default null", () => {
    expect(useCatalogScrollStore.getState().lastActiveKode).toBeNull();
  });

  it("setLastActiveKode() mengubah lastActiveKode", () => {
    useCatalogScrollStore.getState().setLastActiveKode("D-07-OSK");
    expect(useCatalogScrollStore.getState().lastActiveKode).toBe("D-07-OSK");
  });

  it("setLastActiveKode() dipanggil ulang menimpa nilai sebelumnya (selalu yang terbaru)", () => {
    useCatalogScrollStore.getState().setLastActiveKode("D-07-OSK");
    useCatalogScrollStore.getState().setLastActiveKode("D-08-SFN");
    expect(useCatalogScrollStore.getState().lastActiveKode).toBe("D-08-SFN");
  });
});

describe("useGrosirInfoStore", () => {
  it("open default false, show() membuka & close() menutup", () => {
    expect(useGrosirInfoStore.getState().open).toBe(false);
    useGrosirInfoStore.getState().show();
    expect(useGrosirInfoStore.getState().open).toBe(true);
    useGrosirInfoStore.getState().close();
    expect(useGrosirInfoStore.getState().open).toBe(false);
  });
});

describe("useCatalogFilterStore status", () => {
  it("toggles a status and clears it on a second tap", () => {
    useCatalogFilterStore.getState().setStatus("baru");
    expect(useCatalogFilterStore.getState().status).toBe("baru");
    useCatalogFilterStore.getState().setStatus("baru");
    expect(useCatalogFilterStore.getState().status).toBeNull();
  });

  it("status and size replace each other, the fabric stays", () => {
    useCatalogFilterStore.getState().setBahan("Ceruti");
    useCatalogFilterStore.getState().setStatus("terlaris");
    useCatalogFilterStore.getState().setUkuran("Midi");
    expect(useCatalogFilterStore.getState()).toMatchObject({
      status: null,
      ukuran: "Midi",
      bahan: "Ceruti",
    });
    useCatalogFilterStore.getState().setStatus("terlaris");
    expect(useCatalogFilterStore.getState()).toMatchObject({ status: "terlaris", ukuran: null });
  });

  it("reset clears the status too", () => {
    useCatalogFilterStore.getState().setStatus("terlaris");
    useCatalogFilterStore.getState().reset();
    expect(useCatalogFilterStore.getState().status).toBeNull();
  });
});

describe("useCatalogViewStore", () => {
  it("starts with two photos per row", () => {
    expect(useCatalogViewStore.getState().view).toBe("grid");
    useCatalogViewStore.getState().setView("slides");
    expect(useCatalogViewStore.getState().view).toBe("slides");
    useCatalogViewStore.getState().setView("grid");
  });
});
