import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../test/utils";

vi.mock("./queries", () => ({
  useSampelsQuery: vi.fn(),
  useUpdateSampelMutation: vi.fn(),
  useCreatePlanningMutation: vi.fn(),
  useReorderPlanningMutation: vi.fn(),
  useMarkSampelDibuatMutation: vi.fn(),
  useApproveRepeatMutation: vi.fn(),
  useSetWoSelesaiMutation: vi.fn(),
  useUpdatePlanningMutation: vi.fn(),
  useSaveBatchDecisionsMutation: vi.fn(),
  useDeleteSampelMutation: vi.fn(),
  useTogglePinnedMutation: vi.fn(),
  useLogWorkOrderMutation: vi.fn(),
  useSaveWoDraftMutation: vi.fn(),
}));

import {
  useApproveRepeat,
  useCreatePlanning,
  useDeleteSampel,
  useLogWorkOrder,
  useMarkSampelDibuat,
  useReorderPlanning,
  useSampels,
  useSaveBatchDecisions,
  useSaveWoDraft,
  useSetWoSelesai,
  useTogglePinned,
  useUpdatePlanning,
  useUpdateSampel,
  useWoDraft,
} from "./hooks";
import {
  useApproveRepeatMutation,
  useCreatePlanningMutation,
  useDeleteSampelMutation,
  useLogWorkOrderMutation,
  useMarkSampelDibuatMutation,
  useReorderPlanningMutation,
  useSampelsQuery,
  useSaveBatchDecisionsMutation,
  useSaveWoDraftMutation,
  useSetWoSelesaiMutation,
  useTogglePinnedMutation,
  useUpdatePlanningMutation,
  useUpdateSampelMutation,
} from "./queries";
import { useWoDraftStore } from "./store";

const wrapper = createWrapper();
const mockMutate = vi.fn().mockResolvedValue(undefined);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useSampelsQuery).mockReturnValue({
    data: [{ id: "s1" } as never],
    isLoading: false,
  } as never);
  vi.mocked(useUpdateSampelMutation).mockReturnValue({ mutateAsync: mockMutate } as never);
  vi.mocked(useCreatePlanningMutation).mockReturnValue({ mutateAsync: mockMutate } as never);
  vi.mocked(useReorderPlanningMutation).mockReturnValue({ mutateAsync: mockMutate } as never);
  vi.mocked(useMarkSampelDibuatMutation).mockReturnValue({ mutateAsync: mockMutate } as never);
  vi.mocked(useApproveRepeatMutation).mockReturnValue({ mutateAsync: mockMutate } as never);
  vi.mocked(useSaveBatchDecisionsMutation).mockReturnValue({ mutateAsync: mockMutate } as never);
  vi.mocked(useDeleteSampelMutation).mockReturnValue({ mutateAsync: mockMutate } as never);
  vi.mocked(useTogglePinnedMutation).mockReturnValue({ mutateAsync: mockMutate } as never);
  vi.mocked(useLogWorkOrderMutation).mockReturnValue({ mutateAsync: mockMutate } as never);
  vi.mocked(useSaveWoDraftMutation).mockReturnValue({ mutateAsync: mockMutate } as never);
  useWoDraftStore.setState({ drafts: {} });
});

describe("useSampels", () => {
  it("returns sampels and loading=false", () => {
    const { result } = renderHook(() => useSampels(), { wrapper });
    expect(result.current.sampels).toEqual([{ id: "s1" }]);
    expect(result.current.loading).toBe(false);
  });
  it("returns [] when data undefined", () => {
    vi.mocked(useSampelsQuery).mockReturnValue({ data: undefined, isLoading: true } as never);
    const { result } = renderHook(() => useSampels(), { wrapper });
    expect(result.current.sampels).toEqual([]);
    expect(result.current.loading).toBe(true);
  });
});

describe("useUpdateSampel", () => {
  it("returns a callable function", () => {
    const { result } = renderHook(() => useUpdateSampel(), { wrapper });
    expect(typeof result.current).toBe("function");
  });
  it("calls mutateAsync with params", async () => {
    const customMutate = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useUpdateSampelMutation).mockReturnValue({ mutateAsync: customMutate } as never);
    const { result } = renderHook(() => useUpdateSampel(), { wrapper });
    await result.current({
      id: "s1",
      nomor: "SPL-001",
      nama: "X",
      tanggal: "2024-01-01",
      foto: [],
    });
    expect(customMutate).toHaveBeenCalled();
  });
});

describe("useCreatePlanning", () => {
  it("returns a callable function", () => {
    const { result } = renderHook(() => useCreatePlanning(), { wrapper });
    expect(typeof result.current).toBe("function");
  });
  it("calls mutateAsync dengan entry/bahanFotoUrl/modelFotoUrls/bahanItems/urutan", async () => {
    const customMutate = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useCreatePlanningMutation).mockReturnValue({ mutateAsync: customMutate } as never);
    const { result } = renderHook(() => useCreatePlanning(), { wrapper });
    const bahanItems = [{ nama_bahan: "Wolfis" }];
    await result.current(
      { nama: "X", tanggal: "2026-08-01" },
      "bahan.jpg",
      ["m1.jpg"],
      bahanItems,
      2,
    );
    expect(customMutate).toHaveBeenCalledWith({
      entry: { nama: "X", tanggal: "2026-08-01" },
      bahanFotoUrl: "bahan.jpg",
      modelFotoUrls: ["m1.jpg"],
      bahanItems,
      urutan: 2,
    });
  });
});

describe("useReorderPlanning", () => {
  it("returns a callable function", () => {
    const { result } = renderHook(() => useReorderPlanning(), { wrapper });
    expect(typeof result.current).toBe("function");
  });
  it("calls mutateAsync with updates array", async () => {
    const customMutate = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useReorderPlanningMutation).mockReturnValue({ mutateAsync: customMutate } as never);
    const { result } = renderHook(() => useReorderPlanning(), { wrapper });
    const updates = [{ id: "s1", urutan: 0 }];
    await result.current(updates);
    expect(customMutate).toHaveBeenCalledWith(updates);
  });
});

describe("useMarkSampelDibuat", () => {
  it("returns a callable function", () => {
    const { result } = renderHook(() => useMarkSampelDibuat(), { wrapper });
    expect(typeof result.current).toBe("function");
  });
  it("calls mutateAsync dengan id/nomor/nama/foto", async () => {
    const customMutate = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useMarkSampelDibuatMutation).mockReturnValue({ mutateAsync: customMutate } as never);
    const { result } = renderHook(() => useMarkSampelDibuat(), { wrapper });
    await result.current({ id: "s1", nomor: "SPL-001", nama: "X", foto: ["jadi.jpg"] });
    expect(customMutate).toHaveBeenCalledWith({
      id: "s1",
      nomor: "SPL-001",
      nama: "X",
      foto: ["jadi.jpg"],
    });
  });
});

describe("useApproveRepeat", () => {
  it("meneruskan sampel/foto/catatan ke mutateAsync", async () => {
    const customMutate = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useApproveRepeatMutation).mockReturnValue({ mutateAsync: customMutate } as never);
    const { result } = renderHook(() => useApproveRepeat(), { wrapper });
    await result.current({ sampel: { id: "p1" } as never, foto: ["f"], catatan: "c" });
    expect(customMutate).toHaveBeenCalledWith({
      sampel: { id: "p1" },
      foto: ["f"],
      catatan: "c",
    });
  });
});

describe("useSaveBatchDecisions", () => {
  it("returns a callable function", () => {
    const { result } = renderHook(() => useSaveBatchDecisions(), { wrapper });
    expect(typeof result.current).toBe("function");
  });
});

describe("useDeleteSampel", () => {
  it("returns a callable function", () => {
    const { result } = renderHook(() => useDeleteSampel(), { wrapper });
    expect(typeof result.current).toBe("function");
  });
  it("calls mutateAsync with id", async () => {
    const customMutate = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useDeleteSampelMutation).mockReturnValue({ mutateAsync: customMutate } as never);
    const { result } = renderHook(() => useDeleteSampel(), { wrapper });
    await result.current("s1");
    expect(customMutate).toHaveBeenCalledWith("s1");
  });
});

describe("useTogglePinned", () => {
  it("returns a callable function", () => {
    const { result } = renderHook(() => useTogglePinned(), { wrapper });
    expect(typeof result.current).toBe("function");
  });
  it("calls mutateAsync with id & pinned", async () => {
    const customMutate = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useTogglePinnedMutation).mockReturnValue({ mutateAsync: customMutate } as never);
    const { result } = renderHook(() => useTogglePinned(), { wrapper });
    await result.current("s1", true);
    expect(customMutate).toHaveBeenCalledWith({ id: "s1", pinned: true });
  });
});

describe("useLogWorkOrder (permintaan Denny 2026-09: Work Order tukang potong)", () => {
  it("returns a callable function", () => {
    const { result } = renderHook(() => useLogWorkOrder(), { wrapper });
    expect(typeof result.current).toBe("function");
  });
  it("calls mutateAsync with params", async () => {
    const customMutate = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useLogWorkOrderMutation).mockReturnValue({ mutateAsync: customMutate } as never);
    const { result } = renderHook(() => useLogWorkOrder(), { wrapper });
    const params = { sampel: { nomor: "SPL-001" }, sizes: ["Midi"] };
    await result.current(params as never);
    expect(customMutate).toHaveBeenCalledWith(params);
  });
});

describe("useSaveWoDraft (Denny 2026-11-02: 'ada simpan sebagai draft kalau belum mau diprint')", () => {
  it("returns a callable function", () => {
    const { result } = renderHook(() => useSaveWoDraft(), { wrapper });
    expect(typeof result.current).toBe("function");
  });
  it("calls mutateAsync with params", async () => {
    const customMutate = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useSaveWoDraftMutation).mockReturnValue({ mutateAsync: customMutate } as never);
    const { result } = renderHook(() => useSaveWoDraft(), { wrapper });
    const params = { sampel: { id: "s1" }, sizes: ["Midi"], zonaCatatan: {} };
    await result.current(params as never);
    expect(customMutate).toHaveBeenCalledWith(params);
  });
});

describe("useSetWoSelesai", () => {
  it("meneruskan sampel + selesai ke mutasi", async () => {
    vi.mocked(useSetWoSelesaiMutation).mockReturnValue({ mutateAsync: mockMutate } as never);
    const { result } = renderHook(() => useSetWoSelesai(), { wrapper });
    await result.current({ id: "s1" } as never, true);
    expect(mockMutate).toHaveBeenCalledWith({ sampel: { id: "s1" }, selesai: true });
  });
});

describe("useUpdatePlanning", () => {
  it("meneruskan params ke mutasi", async () => {
    vi.mocked(useUpdatePlanningMutation).mockReturnValue({ mutateAsync: mockMutate } as never);
    const { result } = renderHook(() => useUpdatePlanning(), { wrapper });
    await result.current({ id: "p1", nama: "x" } as never);
    expect(mockMutate).toHaveBeenCalledWith({ id: "p1", nama: "x" });
  });
});

describe("useWoDraft (Denny 2026-11-01: draft WO tersimpan kalau modal ditutup)", () => {
  it("draft undefined kalau belum pernah disimpan", () => {
    const { result } = renderHook(() => useWoDraft("s1"), { wrapper });
    expect(result.current.draft).toBeUndefined();
  });

  it("saveDraft menyimpan ke store di bawah sampelId, draft lalu terbaca", () => {
    const { result } = renderHook(() => useWoDraft("s1"), { wrapper });
    result.current.saveDraft({ sizes: ["Midi"] });
    expect(useWoDraftStore.getState().drafts.s1).toEqual({ sizes: ["Midi"] });
  });

  it("clearDraft menghapus draft sampelId itu", () => {
    useWoDraftStore.setState({ drafts: { s1: { sizes: ["Midi"] } } });
    const { result } = renderHook(() => useWoDraft("s1"), { wrapper });
    result.current.clearDraft();
    expect(useWoDraftStore.getState().drafts.s1).toBeUndefined();
  });

  it("sampelId falsy -> saveDraft/clearDraft no-op, tidak error", () => {
    const { result } = renderHook(() => useWoDraft(undefined), { wrapper });
    expect(() => result.current.saveDraft({ sizes: ["Midi"] })).not.toThrow();
    expect(() => result.current.clearDraft()).not.toThrow();
    expect(useWoDraftStore.getState().drafts).toEqual({});
  });
});
