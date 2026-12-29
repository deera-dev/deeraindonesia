import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const soldOutQueryState = { data: undefined as unknown };
const limitedStokQueryState = { data: undefined as unknown };
const baruQueryState = { data: undefined as unknown };
const terlarisQueryState = { data: undefined as unknown };
vi.mock("./queries", () => ({
  useSoldOutKodesQuery: () => soldOutQueryState,
  useLimitedStokKodesQuery: () => limitedStokQueryState,
  useBaruKodesQuery: () => baruQueryState,
  useTerlarisKodesQuery: () => terlarisQueryState,
  soldOutKeys: { all: ["sold-out-kodes"] },
  limitedStokKeys: { all: ["limited-stok-kodes"] },
  baruKeys: { all: ["baru-kodes"] },
  terlarisKeys: { all: ["terlaris-kodes"] },
}));

const modalState = {
  open: false,
  initOpen: vi.fn(),
  show: vi.fn(),
  close: vi.fn(),
};
const searchState = {
  open: false,
  query: "",
  show: vi.fn(),
  close: vi.fn(),
  setQuery: vi.fn(),
};
const filterState = {
  open: false,
  bahan: null as string | null,
  ukuran: null as string | null,
  show: vi.fn(),
  close: vi.fn(),
  setBahan: vi.fn(),
  setUkuran: vi.fn(),
  reset: vi.fn(),
};
const scrollState = { lastActiveKode: null as unknown, setLastActiveKode: vi.fn() };
const viewState = { view: "grid", setView: vi.fn() };
const grosirState = { open: false, show: vi.fn(), close: vi.fn() };
vi.mock("./store", () => ({
  useVisitUsModalStore: (selector) => selector(modalState),
  useCatalogSearchStore: (selector) => selector(searchState),
  useCatalogFilterStore: (selector) => selector(filterState),
  useCatalogScrollStore: (selector) => selector(scrollState),
  useGrosirInfoStore: (selector) => selector(grosirState),
  useCatalogViewStore: (selector) => selector(viewState),
}));

const {
  useSoldOutSet,
  useLimitedStokSet,
  useBaruSet,
  useTerlarisMap,
  useVisitUsModal,
  useCatalogSearch,
  useCatalogFilter,
  useCatalogScrollPosition,
  useCatalogView,
  useGrosirInfo,
  soldOutKeys,
  limitedStokKeys,
  baruKeys,
  terlarisKeys,
} = await import("./hooks");

beforeEach(() => {
  soldOutQueryState.data = undefined;
  limitedStokQueryState.data = undefined;
  baruQueryState.data = undefined;
  terlarisQueryState.data = undefined;
  modalState.open = false;
  modalState.initOpen.mockReset();
  modalState.show.mockReset();
  modalState.close.mockReset();
  searchState.open = false;
  searchState.query = "";
  searchState.show.mockReset();
  searchState.close.mockReset();
  searchState.setQuery.mockReset();
  filterState.open = false;
  filterState.bahan = null;
  filterState.ukuran = null;
  filterState.show.mockReset();
  filterState.close.mockReset();
  filterState.setBahan.mockReset();
  filterState.setUkuran.mockReset();
  filterState.reset.mockReset();
  scrollState.lastActiveKode = null;
  scrollState.setLastActiveKode.mockReset();
});

describe("useSoldOutSet", () => {
  it("fallback ke Set kosong saat data undefined", () => {
    const { result } = renderHook(() => useSoldOutSet());
    expect(result.current).toEqual(new Set());
  });

  it("mengembalikan Set dari data kode sold-out", () => {
    soldOutQueryState.data = ["D-01-OSK", "D-02-SFN"];
    const { result } = renderHook(() => useSoldOutSet());
    expect(result.current.has("D-01-OSK")).toBe(true);
    expect(result.current.has("D-99-XXX")).toBe(false);
  });
});

describe("useVisitUsModal", () => {
  it("mengembalikan open & action dari store", () => {
    modalState.open = true;
    const { result } = renderHook(() => useVisitUsModal());
    expect(result.current.open).toBe(true);

    result.current.show();
    result.current.close();
    result.current.initOpen();
    expect(modalState.show).toHaveBeenCalledTimes(1);
    expect(modalState.close).toHaveBeenCalledTimes(1);
    expect(modalState.initOpen).toHaveBeenCalledTimes(1);
  });
});

describe("re-export soldOutKeys dari ./queries", () => {
  it("tersedia untuk dipakai konsumen", () => {
    expect(soldOutKeys.all).toEqual(["sold-out-kodes"]);
  });
});

describe("re-export limitedStokKeys dari ./queries", () => {
  it("tersedia untuk dipakai konsumen", () => {
    expect(limitedStokKeys.all).toEqual(["limited-stok-kodes"]);
  });
});

describe("re-export baruKeys & terlarisKeys dari ./queries", () => {
  it("tersedia untuk dipakai konsumen", () => {
    expect(baruKeys.all).toEqual(["baru-kodes"]);
    expect(terlarisKeys.all).toEqual(["terlaris-kodes"]);
  });
});

describe("useLimitedStokSet", () => {
  it("fallback ke Set kosong saat data undefined", () => {
    const { result } = renderHook(() => useLimitedStokSet());
    expect(result.current).toEqual(new Set());
  });

  it("mengembalikan Set dari data kode limited-stok", () => {
    limitedStokQueryState.data = ["D-03-OSK"];
    const { result } = renderHook(() => useLimitedStokSet());
    expect(result.current.has("D-03-OSK")).toBe(true);
    expect(result.current.has("D-99-XXX")).toBe(false);
  });
});

describe("useBaruSet", () => {
  it("fallback ke Set kosong saat data undefined", () => {
    const { result } = renderHook(() => useBaruSet());
    expect(result.current).toEqual(new Set());
  });

  it("mengembalikan Set dari data kode baru", () => {
    baruQueryState.data = ["D-04-OSK"];
    const { result } = renderHook(() => useBaruSet());
    expect(result.current.has("D-04-OSK")).toBe(true);
  });
});

describe("useTerlarisMap", () => {
  it("fallback ke Map kosong saat data undefined", () => {
    const { result } = renderHook(() => useTerlarisMap());
    expect(result.current.size).toBe(0);
  });

  it("mengembalikan Map<kode, periode> dari data rpc", () => {
    terlarisQueryState.data = [
      { kode: "D-05-OSK", periode: "30d" },
      { kode: "D-06-SFN", periode: "7d" },
    ];
    const { result } = renderHook(() => useTerlarisMap());
    expect(result.current.get("D-05-OSK")).toBe("30d");
    expect(result.current.get("D-06-SFN")).toBe("7d");
  });

  it("kalau satu kode muncul di >1 periode, pilih periode yang paling relevan (7d > 30d > 90d > all)", () => {
    terlarisQueryState.data = [
      { kode: "D-05-OSK", periode: "30d" },
      { kode: "D-05-OSK", periode: "7d" },
      { kode: "D-05-OSK", periode: "all" },
    ];
    const { result } = renderHook(() => useTerlarisMap());
    expect(result.current.get("D-05-OSK")).toBe("7d");
  });
});

describe("useCatalogSearch", () => {
  it("mengembalikan open, query, & action dari store", () => {
    searchState.open = true;
    searchState.query = "gamis dewi";
    const { result } = renderHook(() => useCatalogSearch());
    expect(result.current.open).toBe(true);
    expect(result.current.query).toBe("gamis dewi");

    result.current.show();
    result.current.close();
    result.current.setQuery("D-07");
    expect(searchState.show).toHaveBeenCalledTimes(1);
    expect(searchState.close).toHaveBeenCalledTimes(1);
    expect(searchState.setQuery).toHaveBeenCalledWith("D-07");
  });
});

describe("useCatalogFilter", () => {
  it("mengembalikan open, bahan, ukuran, & action dari store", () => {
    filterState.open = true;
    filterState.bahan = "Ceruti";
    filterState.ukuran = "Midi";
    const { result } = renderHook(() => useCatalogFilter());
    expect(result.current.open).toBe(true);
    expect(result.current.bahan).toBe("Ceruti");
    expect(result.current.ukuran).toBe("Midi");

    result.current.show();
    result.current.close();
    result.current.setBahan("Sifon");
    result.current.setUkuran("Gamis");
    result.current.reset();
    expect(filterState.show).toHaveBeenCalledTimes(1);
    expect(filterState.close).toHaveBeenCalledTimes(1);
    expect(filterState.setBahan).toHaveBeenCalledWith("Sifon");
    expect(filterState.setUkuran).toHaveBeenCalledWith("Gamis");
    expect(filterState.reset).toHaveBeenCalledTimes(1);
  });
});

describe("useCatalogScrollPosition", () => {
  it("mengembalikan lastActiveKode & setLastActiveKode dari store", () => {
    scrollState.lastActiveKode = "D-07-OSK";
    const { result } = renderHook(() => useCatalogScrollPosition());
    expect(result.current.lastActiveKode).toBe("D-07-OSK");

    result.current.setLastActiveKode("D-08-SFN");
    expect(scrollState.setLastActiveKode).toHaveBeenCalledWith("D-08-SFN");
  });
});

describe("useGrosirInfo", () => {
  it("mengembalikan open & action dari store", () => {
    grosirState.open = true;
    const { result } = renderHook(() => useGrosirInfo());
    expect(result.current.open).toBe(true);
    result.current.show();
    result.current.close();
    expect(grosirState.show).toHaveBeenCalled();
    expect(grosirState.close).toHaveBeenCalled();
  });
});

describe("useCatalogView", () => {
  it("exposes the view and its setter", () => {
    const { result } = renderHook(() => useCatalogView());
    expect(result.current.view).toBe("grid");
    result.current.setView("slides");
    expect(viewState.setView).toHaveBeenCalledWith("slides");
  });
});

describe("stable sets", () => {
  it("keeps the same Baru and Terlaris objects while the data is the same", () => {
    baruQueryState.data = ["A"];
    terlarisQueryState.data = [{ kode: "A", periode: "7d" }];
    const { result, rerender } = renderHook(() => [useBaruSet(), useTerlarisMap()]);
    const before = result.current;
    rerender();
    expect(result.current[0]).toBe(before[0]);
    expect(result.current[1]).toBe(before[1]);
  });
});
