import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/constants", () => ({
  formatHarga: (n) => String(n),
}));

import ProyeksiUtangBahan from "./ProyeksiUtangBahan";

const emptyProyeksi = {
  skedul: [] as unknown[],
  bulanKekurangan: null as unknown,
};

describe("ProyeksiUtangBahan", () => {
  it("renders without crashing with empty skedul", () => {
    const { container } = render(<ProyeksiUtangBahan proyeksi={emptyProyeksi as never} />);
    expect(container).not.toBeEmptyDOMElement();
  });

  it("shows no-utang message when skedul is empty", () => {
    render(<ProyeksiUtangBahan proyeksi={emptyProyeksi as never} />);
    expect(screen.getByText(/Tidak ada utang bahan/i)).toBeInTheDocument();
  });

  it("renders skedul rows when proyeksi has data", () => {
    const proyeksi = {
      totalUtang: 500000,
      netPerMinggu: 100000,
      bulanKekurangan: "2024-03",
      skedul: [
        {
          bulan: "2024-03",
          utangBulanIni: 500000,
          cumulativeUtang: 500000,
          saldoProyeksi: 300000,
          gap: -200000,
          aman: false,
          pcsTambahanPerMinggu: 4,
        },
      ],
    };
    render(<ProyeksiUtangBahan proyeksi={proyeksi as never} />);
    expect(screen.getByText("Maret 2024", { selector: "p" })).toBeInTheDocument();
    expect(screen.getByText("Kurang Rp 200.000")).toBeInTheDocument();
    expect(screen.getByText(/4 pcs\/minggu/)).toBeInTheDocument();
  });
});
