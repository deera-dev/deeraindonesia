import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@react-google-maps/api", () => ({
  InfoWindow: ({ children }) => <div data-testid="info">{children}</div>,
}));

const { default: PetaInfoWindow } = await import("./PetaInfoWindow");

const TOKO = {
  id: "t1",
  nama: "Toko Mawar",
  status_approach: "sudah",
  kesan: "tertarik",
  daerah: "Tegal",
  alamat: "",
  no_hp: "0812",
  lat: 1,
  lng: 2,
};

function setup(props = {}) {
  const p: any = {
    marker: { kind: "toko", data: TOKO },
    selected: false,
    rencanaRow: undefined,
    onClose: vi.fn(),
    onToggle: vi.fn(),
    onFeedback: vi.fn(),
    onDetail: vi.fn(),
    onMovePin: vi.fn(),
    ...props,
  };
  render(<PetaInfoWindow {...p} />);
  return p;
}

describe("PetaInfoWindow", () => {
  it("toko menampilkan status, kesan, daerah dan aksi", () => {
    const p = setup();
    expect(screen.getByText("Sudah didatangi · Tertarik")).toBeInTheDocument();
    expect(screen.getByText("Tegal")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "+ Rencana" }));
    fireEvent.click(screen.getByRole("button", { name: "Detail" }));
    fireEvent.click(screen.getByRole("button", { name: "Pindahkan pin" }));
    expect(p.onToggle).toHaveBeenCalledWith(TOKO);
    expect(p.onDetail).toHaveBeenCalledWith(TOKO);
    expect(p.onMovePin).toHaveBeenCalledWith(TOKO);
    expect(screen.getByRole("link", { name: "WA" })).toHaveAttribute(
      "href",
      expect.stringContaining("wa.me"),
    );
  });

  it("toko di rencana bisa dikeluarkan dan diberi catatan", () => {
    const row = { id: "k1", toko_id: "t1", status: "berlangsung" };
    const p = setup({ selected: true, rencanaRow: row });
    expect(screen.getByText(/Rencana:/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Catatan" }));
    expect(p.onFeedback).toHaveBeenCalledWith(row);
    expect(screen.getByRole("button", { name: "Keluarkan" })).toBeInTheDocument();
  });

  it("pelanggan dengan lokasi perkiraan diberi tanda, tanpa tombol rencana", () => {
    setup({
      marker: {
        kind: "pelanggan",
        data: { id: "p1", nama: "Bu Ani", alamat: "Cideng", geocode_source: "approx-daerah" },
      },
    });
    expect(screen.getByText("Lokasi perkiraan")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "+ Rencana" })).not.toBeInTheDocument();
  });
});
