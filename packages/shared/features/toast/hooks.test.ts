import { beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
const fakeState = { push };

vi.mock("./store", () => ({
  useToastStore: { getState: () => fakeState },
}));

const { toast, useToastStore } = await import("./hooks");

describe("toast singleton", () => {
  beforeEach(() => {
    push.mockReset();
  });

  it("toast.success memanggil store.push('success', msg)", () => {
    toast.success("Data berhasil disimpan");
    expect(push).toHaveBeenCalledWith("success", "Data berhasil disimpan");
  });

  it("toast.error memanggil store.push('error', msg)", () => {
    toast.error("Terjadi kesalahan");
    expect(push).toHaveBeenCalledWith("error", "Terjadi kesalahan");
  });

  it("toast.warn memanggil store.push('warn', msg)", () => {
    toast.warn("Perhatian");
    expect(push).toHaveBeenCalledWith("warn", "Perhatian");
  });

  it("toast.undo menampilkan aksi Batalkan selama 6 detik", () => {
    const onUndo = vi.fn();
    toast.undo("Transfer dihapus", onUndo);
    const [type, msg, opts] = push.mock.calls[0];
    expect(type).toBe("success");
    expect(msg).toBe("Transfer dihapus");
    expect(opts.duration).toBe(6000);
    expect(opts.action.label).toBe("Batalkan");
    opts.action.onClick();
    expect(onUndo).toHaveBeenCalledOnce();
  });

  it("re-export useToastStore tersedia untuk komponen (ToastContainer)", () => {
    expect(useToastStore.getState()).toBe(fakeState);
  });
});
