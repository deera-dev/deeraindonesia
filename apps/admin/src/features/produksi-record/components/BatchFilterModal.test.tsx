import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_BATCH_FILTER } from "../store";
import BatchFilterModal from "./BatchFilterModal";

function renderModal() {
  const props = { onChange: vi.fn(), onApply: vi.fn(), onReset: vi.fn(), onClose: vi.fn() };
  render(<BatchFilterModal draft={{ ...DEFAULT_BATCH_FILTER }} previewCount={7} {...props} />);
  return props;
}
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("BatchFilterModal", () => {
  it("sorts and filters with one tap on a chip", () => {
    const { onChange } = renderModal();
    expect(screen.getByRole("button", { name: "Terbaru" })).toHaveAttribute("aria-pressed", "true");
    press("HPP tertinggi");
    expect(onChange).toHaveBeenCalledWith({ sort: "hpp-tertinggi" });
    press("Belum dihitung");
    expect(onChange).toHaveBeenCalledWith({ bahanStatus: "belum" });
  });

  it("filters by date", () => {
    const { onChange } = renderModal();
    fireEvent.change(screen.getByLabelText("Dari tanggal"), { target: { value: "2026-12-01" } });
    expect(onChange).toHaveBeenCalledWith({ tanggalMin: "2026-12-01" });
    fireEvent.change(screen.getByLabelText("Sampai tanggal"), { target: { value: "2026-12-31" } });
    expect(onChange).toHaveBeenCalledWith({ tanggalMax: "2026-12-31" });
  });

  it.each([
    ["Jumlah potong, dari", "potongMin"],
    ["Jumlah potong, sampai", "potongMax"],
    ["HPP per potong, dari", "hppMin"],
    ["HPP per potong, sampai", "hppMax"],
    ["Upah jahit per potong, dari", "upahJahitMin"],
    ["Upah jahit per potong, sampai", "upahJahitMax"],
  ])("the number range %s is still there, folded", (label, key) => {
    const { onChange } = renderModal();
    press("Saring pakai angka");
    fireEvent.change(screen.getByLabelText(label), { target: { value: "10" } });
    expect(onChange).toHaveBeenCalledWith({ [key]: "10" });
  });

  it("the main button says how many are left", () => {
    const { onApply, onReset, onClose } = renderModal();
    press("Lihat 7 batch");
    expect(onApply).toHaveBeenCalled();
    press("Hapus semua");
    expect(onReset).toHaveBeenCalled();
    press("Tutup");
    expect(onClose).toHaveBeenCalled();
  });
});
