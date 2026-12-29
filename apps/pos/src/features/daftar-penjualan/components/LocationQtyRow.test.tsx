import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import LocationQtyRow from "./LocationQtyRow";

describe("LocationQtyRow", () => {
  it("menampilkan batas tiap lokasi, tanpa lokasi yang stok dan jumlahnya kosong", () => {
    render(
      <LocationQtyRow
        breakdown={[{ location: "gudang", qty: 2 }]}
        maxByLoc={{ gudang: 5, cideng: 3, tegalgubug: 0 }}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText("Gudang · 5")).toBeInTheDocument();
    expect(screen.getByText("Cideng · 3")).toBeInTheDocument();
    expect(screen.queryByText(/Tegalgubug/)).not.toBeInTheDocument();
  });

  it("tombol Tambah nonaktif begitu qty mencapai batas lokasi itu", () => {
    render(
      <LocationQtyRow
        breakdown={[{ location: "gudang", qty: 5 }]}
        maxByLoc={{ gudang: 5, cideng: 3, tegalgubug: 0 }}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Tambah Gudang" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Tambah Cideng" })).not.toBeDisabled();
    expect(screen.queryByRole("button", { name: "Tambah Tegalgubug" })).not.toBeInTheDocument();
  });

  it("tombol Kurangi nonaktif begitu qty lokasi itu sudah 0", () => {
    render(
      <LocationQtyRow
        breakdown={[{ location: "gudang", qty: 1 }]}
        maxByLoc={{ gudang: 5, cideng: 3, tegalgubug: 0 }}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Kurangi Gudang" })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: "Kurangi Cideng" })).toBeDisabled();
  });

  it("klik Tambah memanggil onChange dgn lokasi & qty+1", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <LocationQtyRow
        breakdown={[
          { location: "gudang", qty: 2 },
          { location: "cideng", qty: 1 },
        ]}
        maxByLoc={{ gudang: 5, cideng: 3, tegalgubug: 0 }}
        onChange={onChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Tambah Cideng" }));
    expect(onChange).toHaveBeenCalledWith("cideng", 2);
  });

  it("klik Kurangi memanggil onChange dgn lokasi & qty-1, tidak pernah di bawah 0", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <LocationQtyRow
        breakdown={[{ location: "gudang", qty: 2 }]}
        maxByLoc={{ gudang: 5, cideng: 3, tegalgubug: 0 }}
        onChange={onChange}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Kurangi Gudang" }));
    expect(onChange).toHaveBeenCalledWith("gudang", 1);
  });

  it("lokasi yg tidak ada di breakdown dianggap qty 0", () => {
    render(
      <LocationQtyRow
        breakdown={[{ location: "gudang", qty: 2 }]}
        maxByLoc={{ gudang: 5, cideng: 3, tegalgubug: 0 }}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Kurangi Cideng" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Kurangi Tegalgubug" })).not.toBeInTheDocument();
  });

  it("lokasi yang stoknya habis tetap tampil kalau barangnya dulu diambil dari situ", () => {
    render(
      <LocationQtyRow
        breakdown={[{ location: "tegalgubug", qty: 1 }]}
        maxByLoc={{ gudang: 0, cideng: 0, tegalgubug: 1 }}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByRole("button", { name: "Kurangi Tegalgubug" })).not.toBeDisabled();
    expect(screen.queryByRole("button", { name: "Tambah Gudang" })).not.toBeInTheDocument();
  });

  it("tanpa batas (produk tidak ketemu) tidak menulis angka stok", () => {
    render(
      <LocationQtyRow
        breakdown={[{ location: "gudang", qty: 1 }]}
        maxByLoc={{ gudang: Infinity }}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText("Gudang")).toBeInTheDocument();
    expect(screen.queryByText(/Infinity/)).not.toBeInTheDocument();
  });
});
