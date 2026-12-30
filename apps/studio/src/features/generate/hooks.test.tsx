import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../poses", () => ({
  usePoses: (modelId) => ({
    poses: modelId === "m1" ? [{ id: "p2", is_active: true, is_back_view: true }] : [],
    loading: false,
    error: null,
  }),
}));
const mockProducts = vi.fn();
vi.mock("./queries", () => ({
  useStartGenerateMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useGeneratePollQuery: () => ({ data: undefined, error: null, isLoading: true }),
  useProductSearchQuery: () => ({ data: mockProducts(), isFetching: false, error: null }),
}));

import {
  useGenerateForm,
  useGenerateProgress,
  useHasBackPose,
  useProductByKode,
  useProductSearch,
} from "./hooks";

describe("useGenerateForm", () => {
  it("starts with the last model and pose and can remember a new pick", () => {
    localStorage.setItem(
      "studio_generate_last_pick_v1",
      JSON.stringify({ modelId: "m0", poseId: "p0" }),
    );
    const { result } = renderHook(() => useGenerateForm());
    expect(result.current.form.modelId).toBe("m0");
    expect(result.current.form.poseId).toBe("p0");
    act(() => result.current.setModel("m1"));
    act(() => result.current.setPose("p2"));
    act(() => result.current.rememberPick());
    expect(JSON.parse(localStorage.getItem("studio_generate_last_pick_v1") ?? "{}")).toEqual({
      modelId: "m1",
      poseId: "p2",
    });
    localStorage.removeItem("studio_generate_last_pick_v1");
  });

  it("resets pose when the model changes", () => {
    const { result } = renderHook(() => useGenerateForm());
    act(() => result.current.setPose("p1"));
    act(() => result.current.setModel("m1"));
    expect(result.current.form.modelId).toBe("m1");
    expect(result.current.form.poseId).toBe("");
  });

  it("selects a product and leaves its main colour to the user", () => {
    const { result } = renderHook(() => useGenerateForm());
    act(() =>
      result.current.selectProduct({
        kode: "D-01",
        warna: ["HITAM", "MERAH"],
        image: null,
      }),
    );
    expect(result.current.form.productKode).toBe("D-01");
    expect(result.current.form.productWarna).toBe("");
    act(() => result.current.pickMainWarna("MERAH"));
    expect(result.current.form.productWarna).toBe("MERAH");
    act(() => result.current.setPickerMode("sampel"));
    expect(result.current.form.productKode).toBeNull();
  });

  it("keeps the chosen product for its colours and photo", () => {
    const { result } = renderHook(() => useGenerateForm());
    const product = { kode: "D-01", warna: ["HITAM", "MERAH"], image: "p.jpg" };
    act(() => result.current.selectProduct(product));
    expect(result.current.product).toEqual(product);
    act(() => result.current.setSeriImage("MERAH", "late"));
    expect(result.current.form.seriEntries).toEqual([]);
    act(() => result.current.addSeri("MERAH"));
    act(() => result.current.setSeriImage("MERAH", "m"));
    expect(result.current.form.seriEntries).toEqual([{ warna: "MERAH", image: "m" }]);
    act(() => result.current.pickMainWarna("MERAH"));
    expect(result.current.form.productImages.front).toBe("m");
    act(() => result.current.setPickerMode("sampel"));
    expect(result.current.product).toBeNull();
  });

  it("never sends one product's photos under another code", () => {
    const { result } = renderHook(() => useGenerateForm());
    act(() => result.current.setPickerMode("sampel"));
    act(() => result.current.setImage("front", "sample"));
    act(() => result.current.selectProduct({ kode: "D-01", warna: ["HITAM"], image: null }));
    expect(result.current.form.pickerMode).toBe("produk");
    expect(result.current.form.productImages.front).toBe("sample");
    act(() => result.current.selectProduct({ kode: "D-02", warna: ["HITAM"], image: null }));
    expect(result.current.form.productImages.front).toBeNull();
    act(() => result.current.setImage("front", "d02"));
    act(() => result.current.setPickerMode("sampel"));
    expect(result.current.form.productImages.front).toBeNull();
  });

  it("manages seri entries", () => {
    const { result } = renderHook(() => useGenerateForm());
    act(() => result.current.addSeri(" MERAH "));
    act(() => result.current.addSeri("merah"));
    expect(result.current.form.seriEntries).toEqual([{ warna: "MERAH", image: null }]);
    act(() => result.current.setSeriImage("MERAH", "u"));
    expect(result.current.form.seriEntries[0].image).toBe("u");
    act(() => result.current.removeSeri("MERAH"));
    expect(result.current.form.seriEntries).toEqual([]);
  });

  it("sets images, background and accessories, then resets", () => {
    const { result } = renderHook(() => useGenerateForm());
    act(() => result.current.setImage("front", "f"));
    act(() => result.current.setBackgroundMode("preset"));
    act(() => result.current.setBackgroundPreset("bg1"));
    act(() => result.current.toggleAccessory("a1"));
    act(() => result.current.setProductWarna("BIRU"));
    expect(result.current.form.productImages.front).toBe("f");
    expect(result.current.form.backgroundPresetId).toBe("bg1");
    expect(result.current.form.accessoryPresetIds).toEqual(["a1"]);
    act(() => result.current.toggleAccessory("a1"));
    expect(result.current.form.accessoryPresetIds).toEqual([]);
    act(() => result.current.reset());
    expect(result.current.form.productImages.front).toBeNull();
    expect(result.current.form.backgroundMode).toBe("auto");
  });
});

describe("useProductByKode", () => {
  it("matches the exact code only", () => {
    mockProducts.mockReturnValue([{ kode: "D-10", warna: null, image: null }]);
    expect(renderHook(() => useProductByKode("D-1")).result.current).toMatchObject({
      product: null,
      missing: true,
    });
    expect(renderHook(() => useProductByKode("D-10")).result.current.product?.kode).toBe("D-10");
    expect(renderHook(() => useProductByKode(null)).result.current.missing).toBe(false);
    mockProducts.mockReturnValue(undefined);
  });
});

describe("wrapper hooks", () => {
  it("useHasBackPose", () => {
    expect(renderHook(() => useHasBackPose("m1")).result.current).toBe(true);
    expect(renderHook(() => useHasBackPose("m2")).result.current).toBe(false);
  });

  it("useGenerateProgress and useProductSearch default to empty", () => {
    expect(renderHook(() => useGenerateProgress("s1")).result.current).toEqual({
      progress: null,
      loading: true,
      error: null,
    });
    expect(renderHook(() => useProductSearch("x")).result.current.products).toEqual([]);
  });
});
