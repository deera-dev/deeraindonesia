import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../lib/suratJalanPdf", () => ({
  SURAT_JALAN_GREEN: "#1A472A",
  SURAT_JALAN_LOGOS: { mark: { src: "/m.png" }, word: { src: "/w.png" } },
}));

import SuratJalanPreview from "./SuratJalanPreview";

const spec = {
  no: "SJ-1",
  boxes: [
    { title: "KEPADA", lines: ["TOKO", "0812", null] },
    { title: "DETAIL", lines: [["Tanggal", "20 Des"]] },
  ],
  columns: [
    { key: "kode", label: "KODE", style: "bold" },
    { key: "warna", label: "WARNA", style: "muted" },
    { key: "qty", label: "JUMLAH", align: "right" },
    { key: "cek", label: "CEK", check: true },
  ],
  rows: [
    { group: "D-01", right: "3 pcs" },
    { cells: { kode: "D-01", warna: "HITAM", qty: "3" } },
    { cells: {} },
  ],
  total: { label: "TOTAL", value: "3 pcs" },
  signatures: [{ title: "Pengirim", name: "ADI", sub: "(Gudang)" }, { title: "Penerima" }],
};

describe("SuratJalanPreview", () => {
  it("menampilkan isi spec", () => {
    render(<SuratJalanPreview spec={spec} />);
    for (const t of [
      "SURAT JALAN",
      "Delivery Order",
      "KEPADA",
      "TOKO",
      "0812",
      "Tanggal",
      "20 Des",
      "D-01",
      "HITAM",
      "TOTAL",
      "Pengirim",
      "ADI",
      "(Gudang)",
      "Penerima",
    ]) {
      expect(screen.getAllByText(t).length).toBeGreaterThan(0);
    }
    expect(screen.getAllByText("3 pcs").length).toBe(2);
    expect(screen.getByAltText("DEERA")).toHaveAttribute("src", "/w.png");
  });

  it("judul, badge, keterangan, stamp dan catatan", () => {
    render(
      <SuratJalanPreview
        spec={{
          ...spec,
          title: "JUDUL",
          subtitle: "Sub",
          badge: { label: "DISETUJUI", tone: "approved" },
          note: { title: "KETERANGAN", text: "Pagi" },
          stamp: "Disetujui oleh X",
          remark: "Mohon cek",
        }}
      />,
    );
    for (const t of [
      "JUDUL",
      "Sub",
      "DISETUJUI",
      "KETERANGAN",
      "Pagi",
      "Disetujui oleh X",
      "Mohon cek",
    ]) {
      expect(screen.getByText(t)).toBeInTheDocument();
    }
  });

  it("badge tone tidak dikenal tetap tampil", () => {
    render(<SuratJalanPreview spec={{ ...spec, badge: { label: "LAIN", tone: "x" } }} />);
    expect(screen.getByText("LAIN")).toBeInTheDocument();
  });
});
