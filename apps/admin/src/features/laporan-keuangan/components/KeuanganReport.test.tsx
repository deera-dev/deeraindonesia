import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/constants", () => ({
  formatHarga: (n) => String(n),
}));
vi.mock("html-to-image", () => ({
  toPng: vi.fn().mockResolvedValue("data:image/png;base64,abc"),
}));

import { toPng } from "html-to-image";
import LaporanKeuangan from "./KeuanganReport";

const sales = [
  {
    id: "s1",
    type: "sale",
    date: "2026-07-04",
    total: 100000,
    discount: 0,
    items: [{ kode: "D-01", size: "Midi", harga: 100000, hpp: 80000, qty: 1 }],
  },
  {
    id: "s2",
    type: "retur",
    date: "2026-07-05",
    total: 40000,
    discount: 0,
    items: [{ kode: "D-02", size: "Gamis", harga: 40000, hpp: 30000, qty: 1 }],
  },
];

describe("KeuanganReport", () => {
  it("Simpan PNG memotret lembar laporan gaya surat jalan, lalu lembarnya dilepas", async () => {
    HTMLAnchorElement.prototype.click = vi.fn();
    const user = userEvent.setup();
    render(<LaporanKeuangan sales={sales as never} />);
    expect(screen.queryByText("LAPORAN KEUANGAN")).toBeNull();
    await user.click(screen.getByText("Simpan PNG"));
    await waitFor(() => expect(toPng).toHaveBeenCalled());
    expect(vi.mocked(toPng).mock.calls[0][0]).toHaveTextContent("LAPORAN KEUANGAN");
    await waitFor(() => expect(screen.queryByText("LAPORAN KEUANGAN")).toBeNull());
  });

  it("renders Omset section", () => {
    render(<LaporanKeuangan sales={sales as never} />);
    expect(screen.getAllByText(/Omset|omset/i)[0]).toBeInTheDocument();
  });

  it("shows total omset from non-retur sales", () => {
    render(<LaporanKeuangan sales={sales as never} />);
    expect(screen.getByText("100000")).toBeInTheDocument();
  });

  it("renders with empty sales", () => {
    const { container } = render(<LaporanKeuangan sales={[]} />);
    expect(container).not.toBeEmptyDOMElement();
  });

  it("shows keuntungan section", () => {
    render(<LaporanKeuangan sales={sales as never} />);
    expect(screen.getAllByText(/Untung|keuntungan|Keuntungan/i)[0]).toBeInTheDocument();
  });

  describe("Omset per Hari — retur sbg pengurang di tanggal proses", () => {
    it("hari retur (07-05) menampilkan omset NEGATIF, bukan dikeluarkan dari breakdown", () => {
      render(<LaporanKeuangan sales={sales as never} />);
      expect(screen.getByText("-40000")).toBeInTheDocument();
    });

    it("hari retur juga menampilkan keuntungan negatif (bukan disembunyikan)", () => {
      render(<LaporanKeuangan sales={sales as never} />);
      expect(screen.getByText("-10000")).toBeInTheDocument();
    });

    it("hari transaksi asal (07-04) TIDAK ikut terpotong — retur nempel di tanggalnya sendiri", () => {
      render(<LaporanKeuangan sales={sales as never} />);
      expect(screen.getByText("100000")).toBeInTheDocument();
      expect(screen.queryByText("60000")).not.toBeInTheDocument();
    });

    it("kartu Omset keseluruhan tetap dari realSales saja, tidak ikut dikurangi retur", () => {
      render(<LaporanKeuangan sales={sales as never} />);
      expect(screen.getByText("Rp 100000")).toBeInTheDocument();
    });
  });
});
