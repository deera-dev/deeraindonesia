import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../test/utils";

const api = vi.hoisted(() => ({
  fetchSampels: vi.fn(),
  createPlanning: vi.fn(),
  saveWoDraft: vi.fn(),
  logWorkOrder: vi.fn(),
  approveRepeat: vi.fn(),
  setWoSelesai: vi.fn(),
  fetchSampelProduksi: vi.fn(),
}));
const record = vi.hoisted(() => ({ fetchHppTemplate: vi.fn(), createBatches: vi.fn() }));

vi.mock("./api", () => api);
vi.mock("@deera/shared/features/products/hooks", () => ({ useInvalidateProducts: () => vi.fn() }));
vi.mock("../produksi-hpp", () => ({
  useBahanOptions: () => [
    { id: "b1", nama_bahan: "Rayon", kode_bahan: "2B", satuan: "yard" },
    { id: "b2", nama_bahan: "Katun", kode_bahan: null, satuan: "yard" },
  ],
}));
vi.mock("../produksi-record", async () => ({
  ...(await import("../produksi-record/utils")),
  fetchHppTemplate: record.fetchHppTemplate,
  useCreateBatches: () => record.createBatches,
}));

import { useSampels, useWorkOrder } from "./hooks";
import type { NewPlan, Sampel } from "./schema";
import { useWoDraftStore } from "./store";
import { useCutPlan } from "./useCutPlan";
import { useCreatePlan, useResetWoSizes, useStartSampel } from "./usePlanLifecycle";
import { AUTOSAVE_MS } from "./useWorkOrder";

const wrapper = createWrapper();
const note = { dada: { catatan: "kancing", crop: null, motif: null, aktif: true } };
const row = (o: Partial<Sampel> = {}): Sampel => ({
  id: "s1",
  nomor: "SPL-1",
  nama: "Rayon",
  tanggal: null,
  status: "planning",
  ...o,
});

beforeEach(() => {
  vi.resetAllMocks();
  api.fetchSampels.mockResolvedValue([row()]);
  for (const fn of ["saveWoDraft", "logWorkOrder", "approveRepeat", "setWoSelesai"] as const) {
    api[fn].mockResolvedValue(undefined);
  }
  api.createPlanning.mockImplementation(async (entry) => row({ nama: entry.nama }));
  record.createBatches.mockResolvedValue({ failures: [] });
  record.fetchHppTemplate.mockResolvedValue(null);
  useWoDraftStore.setState({ drafts: {} });
});
afterEach(() => vi.useRealTimers());

describe("useSampels", () => {
  it("returns the plans", async () => {
    const { result } = renderHook(() => useSampels(), { wrapper });
    expect(result.current).toEqual({ sampels: [], loading: true });
    await waitFor(() => expect(result.current.sampels).toHaveLength(1));
  });
});

describe("useCreatePlan", () => {
  const plan = (o: Partial<NewPlan> = {}): NewPlan => ({
    tanggal: "2026-12-28",
    fotos: ["f1"],
    bahanItems: [],
    ...o,
  });
  const repeat = { id: "p1", kode: "D-118-RTW" };
  const run = (p: NewPlan) =>
    renderHook(() => useCreatePlan(), { wrapper }).result.current(p) as Promise<Sampel>;

  it("saves a new model with photos only and starts nothing", async () => {
    await run(plan());
    expect(api.createPlanning).toHaveBeenCalledWith(
      { nama: "Model baru", tanggal: "2026-12-28" },
      null,
      ["f1"],
      [],
      0,
    );
    expect(api.saveWoDraft).not.toHaveBeenCalled();
    expect(api.approveRepeat).not.toHaveBeenCalled();
  });

  it("copies the notes of a repeat without sizes and makes it ready to cut", async () => {
    const created = await run(plan({ repeat, notes: note }));
    expect(api.createPlanning.mock.calls[0]![0]).toEqual({
      nama: "Ulang D-118-RTW",
      tanggal: "2026-12-28",
      repeat,
    });
    expect(api.saveWoDraft.mock.calls[0]![0]).toMatchObject({ sizes: [], zonaCatatan: note });
    expect(api.approveRepeat.mock.calls[0]![0]).toEqual({ id: "s1", foto: [], catatan: null });
    expect(api.logWorkOrder).not.toHaveBeenCalled();
    expect(created).toMatchObject({ status: "approved", repeat_dari_kode: "D-118-RTW" });
  });

  it("starts the sample first when asked", async () => {
    const created = await run(plan({ repeat, notes: note, withSampel: true }));
    expect(api.logWorkOrder.mock.calls[0]![0]).toMatchObject({ sizes: [], zonaCatatan: note });
    expect(api.approveRepeat).not.toHaveBeenCalled();
    expect(created.wo_sampel_at).toBeTruthy();
  });

  it("keeps the notes on the device when saving them fails", async () => {
    api.saveWoDraft.mockRejectedValue(new Error("offline"));
    await run(plan({ repeat, notes: note }));
    expect(useWoDraftStore.getState().drafts.s1).toEqual({ sizes: [], zonaCatatan: note });
  });
});

describe("useStartSampel and useResetWoSizes", () => {
  it("starting keeps the notes", async () => {
    const start = renderHook(() => useStartSampel(), { wrapper }).result.current;
    await start(row({ wo_sizes: ["Midi"], wo_catatan_zona: note }));
    expect(api.logWorkOrder.mock.calls[0]![0]).toMatchObject({
      sizes: ["Midi"],
      zonaCatatan: note,
    });
  });

  it("reset clears the sample sizes but not the notes", async () => {
    const reset = renderHook(() => useResetWoSizes(), { wrapper }).result.current;
    await reset(row({ wo_sizes: ["Midi"], wo_catatan_zona: note }));
    expect(api.saveWoDraft.mock.calls[0]![0]).toMatchObject({ sizes: [], zonaCatatan: note });
    api.saveWoDraft.mockClear();
    await reset(row());
    expect(api.saveWoDraft).not.toHaveBeenCalled();
  });

  it("reset sends unsaved notes from the device before dropping them", async () => {
    useWoDraftStore.setState({ drafts: { s1: { sizes: ["Midi"], zonaCatatan: note } } });
    const reset = renderHook(() => useResetWoSizes(), { wrapper }).result.current;
    api.saveWoDraft.mockRejectedValueOnce(new Error("offline"));
    await expect(reset(row())).rejects.toThrow("offline");
    expect(useWoDraftStore.getState().drafts.s1).toBeDefined();
    await reset(row());
    expect(api.saveWoDraft.mock.calls[1]![0]).toMatchObject({ sizes: [], zonaCatatan: note });
    expect(useWoDraftStore.getState().drafts.s1).toBeUndefined();
  });
});

describe("useWorkOrder", () => {
  it("saves by itself once typing stops", async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useWorkOrder(row()), { wrapper });
    act(() => result.current.patchPart("dada", { catatan: "a" }));
    act(() => result.current.patchPart("dada", { catatan: "ab" }));
    expect(result.current.state).toBe("saving");
    expect(api.saveWoDraft).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(AUTOSAVE_MS + 10));
    expect(api.saveWoDraft).toHaveBeenCalledTimes(1);
    expect(api.saveWoDraft.mock.calls[0]![0].zonaCatatan.dada.catatan).toBe("ab");
    expect(result.current.state).toBe("saved");
    expect(useWoDraftStore.getState().drafts.s1).toBeUndefined();
  });

  it("keeps the work on the device when saving fails, and saves it again", async () => {
    vi.useFakeTimers();
    api.saveWoDraft.mockRejectedValueOnce(new Error("offline"));
    const { result } = renderHook(() => useWorkOrder(row()), { wrapper });
    act(() => result.current.setSizes(["Midi"]));
    await act(() => vi.advanceTimersByTimeAsync(AUTOSAVE_MS + 10));
    expect(result.current.state).toBe("failed");
    expect(useWoDraftStore.getState().drafts.s1?.sizes).toEqual(["Midi"]);
    await act(async () => void (await result.current.flush()));
    expect(result.current.state).toBe("saved");
  });

  it("sends a draft left on the device when opened", async () => {
    useWoDraftStore.setState({ drafts: { s1: { sizes: [], zonaCatatan: note } } });
    const { result } = renderHook(() => useWorkOrder(row()), { wrapper });
    expect(result.current.zona).toEqual(note);
    await waitFor(() => expect(api.saveWoDraft).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(useWoDraftStore.getState().drafts.s1).toBeUndefined());
  });

  it("saves what is left when the screen closes, and removes a part", async () => {
    const { result, unmount } = renderHook(
      () => useWorkOrder(row({ wo_catatan_zona: { ...note, lengan: { ...note.dada } } })),
      { wrapper },
    );
    act(() => result.current.removePart("dada"));
    unmount();
    await waitFor(() => expect(api.saveWoDraft).toHaveBeenCalledTimes(1));
    expect(Object.keys(api.saveWoDraft.mock.calls[0]![0].zonaCatatan)).toEqual(["lengan"]);
  });
});

describe("useCutPlan", () => {
  const input = {
    angka: "133",
    huruf: "JBF",
    sizes: ["Midi", "Gamis"],
    warna: ["HITAM", "NAVY"],
    qty: { Midi: { HITAM: "5", NAVY: "0" }, Gamis: {} },
    tukang: { id: "k1", nama: "Asep" },
    upahJahit: 25000,
  };
  const bahan_items = [{ nama_bahan: "rayon", kode_bahan: "2b" }];
  const cut = () => renderHook(() => useCutPlan(), { wrapper }).result.current;

  it("makes a batch for the filled sizes only and marks the plan as cut", async () => {
    const result = await cut()(row({ status: "approved", bahan_items }), input);
    const [entries, shared] = record.createBatches.mock.calls[0]!;
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      kode: "D-133-JBF",
      totalKain: 5,
      sizes: [{ size: "Midi", warna: [{ warna: "HITAM", qty: 5 }] }],
      warnaList: ["HITAM", "NAVY"],
    });
    expect(shared).toMatchObject({ sampelId: "s1", tukangPotongId: "k1", upahJahit: 25000 });
    expect(shared.bahanList.map((b: { id: string }) => b.id)).toEqual(["b1"]);
    expect(api.setWoSelesai.mock.calls[0]![0]).toMatchObject({ id: "s1", selesai: true });
    expect(result).toEqual({
      kode: "D-133-JBF",
      total: 5,
      cardsFailed: false,
      noHpp: true,
      notMarked: false,
    });
  });

  it("uses one colourless column, and says what did not work", async () => {
    record.createBatches.mockResolvedValue({ failures: [{}] });
    api.setWoSelesai.mockRejectedValue(new Error("offline"));
    const result = await cut()(row({ status: "approved" }), {
      ...input,
      warna: [],
      qty: { Midi: { _: "7" } },
    });
    expect(record.createBatches.mock.calls[0]![0][0].sizes).toEqual([
      { size: "Midi", warna: [{ warna: "_", qty: 7 }] },
    ]);
    expect(result).toMatchObject({ total: 7, cardsFailed: true, notMarked: true });
  });

  it("passes on the prices that could not be put back", async () => {
    record.createBatches.mockResolvedValue({ failures: [], lostPrices: ["D-133-JBF: Midi"] });
    const result = await cut()(row({ status: "approved" }), input);
    expect(result.lostPrices).toEqual(["D-133-JBF: Midi"]);
  });

  it("does not mark the plan when the batch fails", async () => {
    record.createBatches.mockRejectedValue(new Error("boom"));
    await expect(cut()(row({ status: "approved" }), input)).rejects.toThrow("boom");
    expect(api.setWoSelesai).not.toHaveBeenCalled();
  });
});
