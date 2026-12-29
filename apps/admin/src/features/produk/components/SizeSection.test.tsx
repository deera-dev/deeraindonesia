import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SizeSection from "./SizeSection";

function renderSection(overrides = {}) {
  return render(
    <SizeSection
      activeSet={new Set()}
      hargaMap={{}}
      onToggle={vi.fn()}
      onHarga={vi.fn()}
      saving={false}
      {...overrides}
    />,
  );
}

const chip = (name: string) => screen.getByRole("button", { name });

describe("SizeSection", () => {
  it("merender semua ukuran sesuai SIZE_PRESETS, yang aktif tertandai", () => {
    renderSection({ activeSet: new Set(["Midi"]) });
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Midi",
      "Midi Jumbo",
      "Gamis",
      "Gamis Jumbo",
      "Super Jumbo",
    ]);
    expect(chip("Midi")).toHaveAttribute("aria-pressed", "true");
    expect(chip("Gamis")).toHaveAttribute("aria-pressed", "false");
  });

  it("dimensi LD/PB tampil di ukuran yang aktif", () => {
    renderSection({ activeSet: new Set(["Midi", "Gamis Jumbo"]) });
    expect(screen.getByText("LD 110 · PB 130 cm")).toBeInTheDocument();
    expect(screen.getByText("LD 120 · PB 140 cm")).toBeInTheDocument();
    expect(screen.queryByText("LD 110 · PB 140 cm")).toBeNull();
  });

  it("tap ukuran memanggil onToggle(size), tidak saat saving=true", () => {
    const onToggle = vi.fn();
    const { unmount } = renderSection({ onToggle });
    fireEvent.click(chip("Midi"));
    expect(onToggle).toHaveBeenCalledWith("Midi");
    unmount();
    onToggle.mockClear();
    renderSection({ onToggle, saving: true });
    fireEvent.click(chip("Midi"));
    expect(onToggle).not.toHaveBeenCalled();
  });

  it("harga hanya bisa diisi untuk ukuran aktif, terkunci saat saving", () => {
    const { unmount } = renderSection({ activeSet: new Set(["Midi", "Gamis"]) });
    expect(screen.getByLabelText("Harga Midi")).toBeEnabled();
    expect(screen.getByLabelText("Harga Gamis")).toBeEnabled();
    expect(screen.queryByLabelText("Harga Midi Jumbo")).toBeNull();
    unmount();
    renderSection({ activeSet: new Set(["Midi"]), saving: true });
    expect(screen.getByLabelText("Harga Midi")).toBeDisabled();
  });

  it("onChange input harga memanggil onHarga(size, value)", () => {
    const onHarga = vi.fn();
    renderSection({ activeSet: new Set(["Midi"]), onHarga });
    fireEvent.change(screen.getByLabelText("Harga Midi"), { target: { value: "230000" } });
    expect(onHarga).toHaveBeenCalledWith("Midi", "230000");
  });

  it("menampilkan nilai harga dari hargaMap pada input yang sesuai", () => {
    renderSection({ activeSet: new Set(["Gamis"]), hargaMap: { Gamis: "180000" } });
    expect(screen.getByLabelText("Harga Gamis")).toHaveValue("180.000");
  });
});
