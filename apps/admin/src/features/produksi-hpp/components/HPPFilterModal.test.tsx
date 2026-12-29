import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_HPP_FILTER } from "../store";
import HPPFilterModal from "./HPPFilterModal";

function renderModal(props = {}) {
  return render(
    <HPPFilterModal
      draft={{ ...DEFAULT_HPP_FILTER }}
      onChange={vi.fn()}
      previewCount={3}
      onApply={vi.fn()}
      onReset={vi.fn()}
      onClose={vi.fn()}
      {...props}
    />,
  );
}

describe("HPPFilterModal", () => {
  it("menampilkan judul dan bagian filter", () => {
    renderModal();
    expect(screen.getByText("Urutkan dan saring")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "HPP per baju" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Urutkan" })).toBeInTheDocument();
  });

  it("tombol Lihat menampilkan previewCount", () => {
    renderModal({ previewCount: 4 });
    expect(screen.getByRole("button", { name: "Lihat 4 HPP" })).toBeInTheDocument();
  });

  it("ubah input hppMin memanggil onChange dengan patch yang benar", () => {
    const onChange = vi.fn();
    renderModal({ onChange });
    fireEvent.change(screen.getByPlaceholderText("Dari"), { target: { value: "50000" } });
    expect(onChange).toHaveBeenCalledWith({ hppMin: "50000" });
  });

  it("ubah input hppMax memanggil onChange dengan patch yang benar", () => {
    const onChange = vi.fn();
    renderModal({ onChange });
    fireEvent.change(screen.getByPlaceholderText("Sampai"), { target: { value: "150000" } });
    expect(onChange).toHaveBeenCalledWith({ hppMax: "150000" });
  });

  it("ubah pilih Urutkan memanggil onChange", () => {
    const onChange = vi.fn();
    renderModal({ onChange });
    fireEvent.click(screen.getByRole("button", { name: "HPP terendah" }));
    expect(onChange).toHaveBeenCalledWith({ sort: "hpp-terendah" });
  });

  it("klik Lihat memanggil onApply", () => {
    const onApply = vi.fn();
    renderModal({ onApply });
    fireEvent.click(screen.getByRole("button", { name: /^Lihat/ }));
    expect(onApply).toHaveBeenCalled();
  });

  it("klik Hapus semua memanggil onReset", () => {
    const onReset = vi.fn();
    renderModal({ onReset });
    fireEvent.click(screen.getByRole("button", { name: "Hapus semua" }));
    expect(onReset).toHaveBeenCalled();
  });

  it("klik tombol tutup memanggil onClose", () => {
    const onClose = vi.fn();
    renderModal({ onClose });
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("klik overlay memanggil onClose", () => {
    const onClose = vi.fn();
    renderModal({ onClose });
    fireEvent.click(screen.getByRole("dialog").parentElement!.firstElementChild!);
    expect(onClose).toHaveBeenCalled();
  });
});
