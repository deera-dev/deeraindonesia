import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../hooks", async () => await vi.importActual<Record<string, unknown>>("../utils"));
vi.mock("./PetaTerdekat", () => ({ default: () => <div>Terdekat</div> }));

const { default: PetaBottomBar } = await import("./PetaBottomBar");

function setup(props = {}) {
  const p: any = {
    next: null,
    onCatat: vi.fn(),
    nearestShown: [],
    nearestMode: null,
    sheetOpen: false,
    selected: new Map([["t1", { id: "t1" }]]),
    visibleCount: 12,
    noLocCount: 3,
    routeStopCount: 2,
    computingRoute: false,
    route: null,
    gmapsUrl: null,
    onToggle: vi.fn(),
    onSelectAll: vi.fn(),
    onFocus: vi.fn(),
    onCloseNearest: vi.fn(),
    onOpenSheet: vi.fn(),
    onHitungRute: vi.fn(),
    ...props,
  };
  render(<PetaBottomBar {...p} />);
  return p;
}

describe("PetaBottomBar", () => {
  it("ringkasan jumlah toko, rencana dan toko tanpa titik membuka daftar", () => {
    const p = setup();
    expect(screen.getByText(/12 toko/)).toBeInTheDocument();
    expect(screen.getByText("3 belum ada titik")).toBeInTheDocument();
    fireEvent.click(screen.getByText(/12 toko/));
    expect(p.onOpenSheet).toHaveBeenCalled();
  });

  it("tombol Rute menghitung rute untuk toko di rencana", () => {
    const p = setup();
    fireEvent.click(screen.getByRole("button", { name: "Rute (2)" }));
    expect(p.onHitungRute).toHaveBeenCalled();
  });

  it("hasil rute menampilkan jarak, waktu dan tautan Google Maps", () => {
    setup({
      route: { order: [], totalKm: 4.26, totalMinutes: 15.4, directionsResult: {} },
      gmapsUrl: "https://www.google.com/maps/dir/x",
    });
    expect(screen.getByText(/4\.3 km · 15 mnt/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Buka di Google Maps" })).toHaveAttribute(
      "href",
      "https://www.google.com/maps/dir/x",
    );
  });

  it("daftar terdekat disembunyikan saat daftar toko terbuka", () => {
    setup({ nearestShown: [{ id: "t1" }], sheetOpen: true });
    expect(screen.queryByText("Terdekat")).not.toBeInTheDocument();
  });

  describe("toko berikutnya", () => {
    const next = {
      row: { id: "k1", toko_id: "t1", status: "rencana" },
      toko: { id: "t1", nama: "UD Putra", daerah: "Tegal" },
      jarak: { distanceKm: 1.24, isEstimate: true },
      directionsUrl: "https://www.google.com/maps/dir/?api=1&destination=1,2",
    };

    it("langsung kelihatan, Catat hasil cukup satu tap", () => {
      const p = setup({ next });
      const card = screen.getByRole("region", { name: "Toko berikutnya" });
      expect(card).toHaveTextContent("Berikutnya · ± 1.2 km · Tegal");
      expect(card).toHaveTextContent("UD Putra");
      fireEvent.click(screen.getByRole("button", { name: "Catat hasil" }));
      expect(p.onCatat).toHaveBeenCalledWith(next.row);
      expect(screen.getByRole("link", { name: "Arah ke UD Putra" })).toHaveAttribute(
        "href",
        next.directionsUrl,
      );
    });

    it("tanpa rencana kartunya tidak ada, daftar tetap bisa dibuka", () => {
      const p = setup();
      expect(screen.queryByRole("region")).not.toBeInTheDocument();
      fireEvent.click(screen.getByText("Daftar"));
      expect(p.onOpenSheet).toHaveBeenCalled();
    });
  });
});
