import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CariTokoRow from "./CariTokoRow";

const R = {
  id: "g1",
  nama: "Toko Gamis",
  alamat: "Jl. Raya",
  lat: 1,
  lng: 2,
  place: null as unknown,
};

describe("CariTokoRow", () => {
  it("toko baru bisa ditambah", () => {
    const onAdd = vi.fn();
    render(
      <CariTokoRow
        result={R as never}
        added={false}
        exists={false}
        adding={false}
        disabled={false}
        onAdd={onAdd}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
    expect(onAdd).toHaveBeenCalled();
  });

  it("toko yang sudah ada tidak punya tombol Tambah", () => {
    render(
      <CariTokoRow
        result={R as never}
        added={false}
        exists
        adding={false}
        disabled={false}
        onAdd={vi.fn()}
      />,
    );
    expect(screen.getByText("Sudah ada")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tambah" })).not.toBeInTheDocument();
  });
});
