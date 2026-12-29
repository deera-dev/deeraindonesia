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
    render(<SuratJalanPreview spec={spec as never} />);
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
        spec={
          {
            ...spec,
            title: "JUDUL",
            subtitle: "Sub",
            badge: { label: "DISETUJUI", tone: "approved" },
            note: { title: "KETERANGAN", text: "Pagi" },
            stamp: "Disetujui oleh X",
            remark: "Mohon cek",
          } as never
        }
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
    render(<SuratJalanPreview spec={{ ...spec, badge: { label: "LAIN", tone: "x" } } as never} />);
    expect(screen.getByText("LAIN")).toBeInTheDocument();
  });
});

describe("SuratJalanPreview ringkasan", () => {
  it("baris grup dgn kolom tambahan, ringkasan, catatan kaki dan satu tanda tangan", () => {
    render(
      <SuratJalanPreview
        spec={{
          no: "INV-1",
          title: "INVOICE",
          boxes: [{ title: "KEPADA", lines: ["VENDOR"] }],
          columns: [
            { key: "size", label: "KODE" } as never,
            { key: "qty", label: "QTY", align: "right" } as never,
            { key: "subtotal", label: "SUBTOTAL", align: "right" } as never,
          ],
          qtyKey: "subtotal",
          rows: [{ group: "D-01", right: "Rp 10.000", extra: { qty: "2 pcs" } }],
          total: { label: "TOTAL UPAH", value: "Rp 10.000" },
          summary: [
            { label: "Sudah dibayar", value: "-Rp 4.000", tone: "minus" },
            { label: "Total ditransfer", value: "Rp 6.000", tone: "strong" },
          ],
          footnotes: ["* Perkiraan."],
          signatures: [{ title: "Hormat kami", name: "DEERA" }],
        }}
      />,
    );
    for (const t of [
      "INVOICE",
      "2 pcs",
      "Rp 10.000",
      "Sudah dibayar",
      "-Rp 4.000",
      "Total ditransfer",
      "Rp 6.000",
      "* Perkiraan.",
      "Hormat kami",
    ]) {
      expect(screen.getAllByText(t).length).toBeGreaterThan(0);
    }
  });
});
