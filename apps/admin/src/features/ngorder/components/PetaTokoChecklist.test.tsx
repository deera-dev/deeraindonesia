import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/geocode", () => ({ geocodeAddressMulti: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));
vi.mock("../hooks", async () => ({
  ...(await vi.importActual<Record<string, unknown>>("../utils")),
  useSetTokoLocationMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

import PetaTokoChecklist from "./PetaTokoChecklist";

const tokoList = [
  {
    id: "a",
    nama: "Toko A",
    alamat: "Jl. Mawar, Tegal",
    lat: 1,
    lng: 2,
    media_sosial: "IG/TikTok @toko.a, FB @tokoa",
    status_approach: "belum",
  },
  { id: "b", nama: "Toko B", media_sosial: null, status_approach: "sudah", kesan: "tertarik" },
];

describe("PetaTokoChecklist", () => {
  it("menampilkan link Google Maps & sosmed tiap toko", () => {
    render(
      <PetaTokoChecklist
        onOpen={vi.fn()}
        onPlacePin={vi.fn()}
        tokoList={tokoList as never}
        selected={new Set() as never}
        onToggle={vi.fn()}
      />,
    );
    const maps = screen.getAllByRole("link", { name: "Google Maps" });
    expect(maps).toHaveLength(2);
    expect(maps[0].getAttribute("href")).toContain("query=Toko%20A%2C%20Jl.%20Mawar%2C%20Tegal");
    expect(screen.getByRole("link", { name: "IG @toko.a" })).toHaveAttribute(
      "href",
      "https://instagram.com/toko.a",
    );
    expect(screen.getByRole("link", { name: "TikTok @toko.a" })).toHaveAttribute(
      "href",
      "https://www.tiktok.com/@toko.a",
    );
    expect(screen.getByRole("link", { name: "FB @tokoa" })).toHaveAttribute(
      "href",
      "https://www.facebook.com/tokoa",
    );
  });

  it("toko tanpa titik tetap bisa masuk rencana, ada Cari titik & Taruh pin", () => {
    const onToggle = vi.fn();
    const onPlacePin = vi.fn();
    render(
      <PetaTokoChecklist
        onOpen={vi.fn()}
        tokoList={tokoList as never}
        selected={new Set(["a"]) as never}
        onToggle={onToggle}
        onPlacePin={onPlacePin}
      />,
    );
    const checkB = screen.getByRole("button", { name: "Masukkan Toko B ke rencana" });
    expect(checkB).not.toBeDisabled();
    fireEvent.click(checkB);
    expect(onToggle).toHaveBeenCalledWith(tokoList[1]);
    expect(screen.getByRole("button", { name: "Keluarkan Toko A dari rencana" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText(/Belum ada titik/)).toHaveClass("text-aurum-warning");
    expect(checkB).toHaveTextContent("Belum ada titik");
    fireEvent.click(screen.getByRole("button", { name: "Menu Toko B" }));
    expect(screen.getByRole("menuitem", { name: "Cari titik otomatis" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("menuitem", { name: "Taruh pin di peta" }));
    expect(onPlacePin).toHaveBeenCalledWith(tokoList[1]);
    expect(screen.queryByRole("button", { name: "Menu Toko A" })).not.toBeInTheDocument();
  });

  it("menampilkan status approach + kesan dengan Ubah di menu dan tombol Detail", () => {
    const onEdit = vi.fn();
    const onOpen = vi.fn();
    render(
      <PetaTokoChecklist
        onPlacePin={vi.fn()}
        tokoList={tokoList as never}
        selected={new Set() as never}
        onToggle={vi.fn()}
        onEdit={onEdit}
        onOpen={onOpen}
      />,
    );
    expect(screen.getByText(/Tertarik/)).toHaveClass("text-aurum-success");
    expect(screen.getByText(/Sudah didatangi/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Menu Toko A" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Ubah" }));
    expect(onEdit).toHaveBeenCalledWith(tokoList[0]);
    fireEvent.click(screen.getByRole("button", { name: "Detail Toko B" }));
    expect(onOpen).toHaveBeenCalledWith(tokoList[1]);
  });
});
