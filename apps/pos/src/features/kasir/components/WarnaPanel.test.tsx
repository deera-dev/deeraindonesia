import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/constants", () => ({
  formatHarga: (n) => String(n),
}));
vi.mock("@deera/shared/lib/marketDay", () => ({
  getMarketLabel: vi.fn(() => "Gudang"),
  LOCATIONS: ["gudang", "cideng", "tegalgubug"],
}));
vi.mock("../../../shared/lib/salesUtils", () => ({
  getStokWarna: vi.fn((product, size, warna, loc) => {
    return product._stokMap?.[warna] ?? 5;
  }),
  getEffectiveStokWarna: vi.fn((product, size, warna) => {
    return product._stokMap?.[warna] ?? 5;
  }),
  getStokAllLocations: vi.fn((product, size, warna) => {
    return product._stokAllLoc?.[warna] ?? { gudang: 5, cideng: 0, tegalgubug: 0 };
  }),
}));

import WarnaPanel from "./WarnaPanel";

const product = {
  kode: "D-01",
  hpp: 80000,
  warna: ["HITAM", "MERAH"],
  _stokMap: { HITAM: 5, MERAH: 3 },
};
const variant = { size: "Midi", harga: 100000 };
const warnaPanel = { product, variant };

const productMulti = {
  kode: "D-02",
  hpp: 60000,
  warna: ["HITAM"],
  _stokAllLoc: { HITAM: { gudang: 4, cideng: 2, tegalgubug: 0 } },
};
const warnaPanelMulti = { product: productMulti, variant };

const baseProps = {
  warnaPanel,
  selectedWarna: {},
  location: "gudang",
  onClose: vi.fn(),
  onConfirm: vi.fn(),
  onSelectAll: vi.fn(),
  onReset: vi.fn(),
  onSetWarna: vi.fn(),
};

describe("WarnaPanel", () => {
  it("returns null when warnaPanel=null", () => {
    const { container } = render(<WarnaPanel as as never never {...baseProps} warnaPanel={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows product kode and size", () => {
    render(<WarnaPanel as as never never {...baseProps} />);
    expect(screen.getByRole("dialog", { name: "D-01 · Midi" })).toBeInTheDocument();
  });

  it("shows all warna options", () => {
    render(<WarnaPanel as as never never {...baseProps} />);
    expect(screen.getByText("HITAM")).toBeInTheDocument();
    expect(screen.getByText("MERAH")).toBeInTheDocument();
  });

  it("calls onClose when backdrop clicked", () => {
    const onClose = vi.fn();
    render(<WarnaPanel as as never never {...baseProps} onClose={onClose} />);
    const backdrop = document.querySelector(".aurum-modal-scrim")!;
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onClose when × button clicked", () => {
    const onClose = vi.fn();
    render(<WarnaPanel as as never never {...baseProps} onClose={onClose} />);
    fireEvent.click(screen.getByLabelText("Tutup"));
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onSelectAll when Seri Penuh clicked", () => {
    const onSelectAll = vi.fn();
    render(<WarnaPanel as as never never {...baseProps} onSelectAll={onSelectAll} />);
    fireEvent.click(screen.getByText(/Seri Penuh/));
    expect(onSelectAll).toHaveBeenCalled();
  });

  it("calls onReset when Reset clicked", () => {
    const onReset = vi.fn();
    render(<WarnaPanel as as never never {...baseProps} onReset={onReset} />);
    fireEvent.click(screen.getByText("Reset"));
    expect(onReset).toHaveBeenCalled();
  });

  it("calls onSetWarna when warna checkbox button clicked", () => {
    const onSetWarna = vi.fn();
    render(<WarnaPanel as as never never {...baseProps} onSetWarna={onSetWarna} />);
    fireEvent.click(screen.getAllByRole("button").find((b) => b.textContent.includes("HITAM"))!);
    expect(onSetWarna).toHaveBeenCalledWith("HITAM", 1);
  });

  it("konfirmasi button disabled when nothing selected", () => {
    render(<WarnaPanel as as never never {...baseProps} selectedWarna={{}} />);
    expect(screen.getByText("Tambah ke Keranjang")).toBeDisabled();
  });

  it("konfirmasi button enabled when something selected", () => {
    render(<WarnaPanel as as never never {...baseProps} selectedWarna={{ HITAM: 2 }} />);
    expect(screen.getByText("Tambah ke Keranjang")).not.toBeDisabled();
  });

  it("calls onConfirm when Tambah ke Keranjang clicked", () => {
    const onConfirm = vi.fn();
    render(
      <WarnaPanel
        as
        as
        never
        never
        {...baseProps}
        selectedWarna={{ HITAM: 1 }}
        onConfirm={onConfirm}
      />,
    );
    fireEvent.click(screen.getByText("Tambah ke Keranjang"));
    expect(onConfirm).toHaveBeenCalledWith();
  });

  it("Lanjut Pilih Produk memanggil onConfirm({ lanjut: true }) dan disabled tanpa pilihan", () => {
    const onConfirm = vi.fn();
    const { rerender } = render(
      <WarnaPanel as as never never {...baseProps} selectedWarna={{}} onConfirm={onConfirm} />,
    );
    expect(screen.getByText("Lanjut Pilih Produk")).toBeDisabled();
    rerender(
      <WarnaPanel
        as
        as
        never
        never
        {...baseProps}
        selectedWarna={{ HITAM: 1 }}
        onConfirm={onConfirm}
      />,
    );
    fireEvent.click(screen.getByText("Lanjut Pilih Produk"));
    expect(onConfirm).toHaveBeenCalledWith({ lanjut: true });
  });

  it("shows qty stepper when warna is selected", () => {
    render(<WarnaPanel as as never never {...baseProps} selectedWarna={{ HITAM: 2 }} />);
    expect(screen.getByLabelText("Kurangi")).toBeInTheDocument();
    expect(screen.getByLabelText("Tambah")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("shows habis label when stok=0", () => {
    const productNoStok = { ...product, _stokMap: { HITAM: 0, MERAH: 3 } };
    render(
      <WarnaPanel
        as
        as
        never
        never
        {...baseProps}
        warnaPanel={{ product: productNoStok, variant }}
      />,
    );
    expect(screen.getByText("habis")).toBeInTheDocument();
  });

  it("shows total amount when warna selected", () => {
    render(<WarnaPanel as as never never {...baseProps} selectedWarna={{ HITAM: 2, MERAH: 1 }} />);
    expect(screen.getByText(/300000/)).toBeInTheDocument();
    expect(screen.getByText("3 pcs dipilih")).toBeInTheDocument();
  });

  it("shows location label", () => {
    render(<WarnaPanel as as never never {...baseProps} />);
    expect(screen.getByText(/Gudang/)).toBeInTheDocument();
  });

  describe("mode gabungan", () => {
    it("does not render per-location steppers when gabungan=false (regression)", () => {
      render(<WarnaPanel as as never never {...baseProps} selectedWarna={{ HITAM: 2 }} />);
      expect(screen.queryByText("GD · 5 pcs")).not.toBeInTheDocument();
    });

    it("shows per-location stok when a warna is selected", () => {
      render(
        <WarnaPanel
          as
          as
          never
          never
          {...baseProps}
          warnaPanel={warnaPanelMulti}
          gabungan={true}
          selectedWarna={{ HITAM: 6 }}
          selectedBreakdown={{ HITAM: { gudang: 4, cideng: 2 } }}
        />,
      );
      expect(screen.getByText("GD · 4 pcs")).toBeInTheDocument();
      expect(screen.getByText("CD · 2 pcs")).toBeInTheDocument();
      expect(screen.getByText("TG · 0 pcs")).toBeInTheDocument();
    });

    it("clicking checkbox on unselected warna assigns qty 1 to active location", () => {
      const onSetWarnaLoc = vi.fn();
      render(
        <WarnaPanel
          {...baseProps}
          warnaPanel={warnaPanelMulti}
          gabungan={true}
          onSetWarnaLoc={onSetWarnaLoc}
        />,
      );
      fireEvent.click(screen.getAllByRole("button").find((b) => b.textContent.includes("HITAM"))!);
      expect(onSetWarnaLoc).toHaveBeenCalledWith("HITAM", "gudang", 1);
    });

    it("clicking checkbox on selected warna clears all locations", () => {
      const onSetWarnaLoc = vi.fn();
      render(
        <WarnaPanel
          {...baseProps}
          warnaPanel={warnaPanelMulti}
          gabungan={true}
          selectedWarna={{ HITAM: 6 }}
          selectedBreakdown={{ HITAM: { gudang: 4, cideng: 2 } }}
          onSetWarnaLoc={onSetWarnaLoc}
        />,
      );
      fireEvent.click(screen.getAllByRole("button").find((b) => b.textContent.includes("HITAM"))!);
      expect(onSetWarnaLoc).toHaveBeenCalledWith("HITAM", "gudang", 0);
      expect(onSetWarnaLoc).toHaveBeenCalledWith("HITAM", "cideng", 0);
      expect(onSetWarnaLoc).toHaveBeenCalledWith("HITAM", "tegalgubug", 0);
    });

    it("clicking + on a location stepper calls onSetWarnaLoc with incremented qty", () => {
      const onSetWarnaLoc = vi.fn();
      render(
        <WarnaPanel
          {...baseProps}
          warnaPanel={warnaPanelMulti}
          gabungan={true}
          selectedWarna={{ HITAM: 4 }}
          selectedBreakdown={{ HITAM: { gudang: 4, cideng: 0 } }}
          onSetWarnaLoc={onSetWarnaLoc}
        />,
      );
      fireEvent.click(screen.getByLabelText("Tambah CD"));
      expect(onSetWarnaLoc).toHaveBeenCalledWith("HITAM", "cideng", 1);
    });

    it("+ button on a location stepper is disabled at that location's own stok cap", () => {
      render(
        <WarnaPanel
          as
          as
          never
          never
          {...baseProps}
          warnaPanel={warnaPanelMulti}
          gabungan={true}
          selectedWarna={{ HITAM: 4 }}
          selectedBreakdown={{ HITAM: { gudang: 4, cideng: 0 } }}
        />,
      );
      expect(screen.getByLabelText("Tambah GD")).toBeDisabled();
    });

    it("clicking - on a location stepper calls onSetWarnaLoc with decremented qty", () => {
      const onSetWarnaLoc = vi.fn();
      render(
        <WarnaPanel
          {...baseProps}
          warnaPanel={warnaPanelMulti}
          gabungan={true}
          selectedWarna={{ HITAM: 6 }}
          selectedBreakdown={{ HITAM: { gudang: 4, cideng: 2 } }}
          onSetWarnaLoc={onSetWarnaLoc}
        />,
      );
      fireEvent.click(screen.getByLabelText("Kurangi GD"));
      expect(onSetWarnaLoc).toHaveBeenCalledWith("HITAM", "gudang", 3);
    });
  });
});
