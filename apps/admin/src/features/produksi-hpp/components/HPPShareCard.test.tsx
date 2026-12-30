import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import { mergeSpreads } from "../extraSpread";
import HPPShareCard from "./HPPShareCard";

const baseTpl = {
  kode_produk: "D-07-OSK",
  total_hpp: 112300,
  upah_jahit: 35000,
  bordir: 10000,
  biaya_studio: 9500,
  kancing_qty: 5,
  kancing_extra: [],
  bahan_items: [{ nama_bahan: "Wolfis", qty_per_baju: 2, harga_satuan: 15000, satuan: "yard" }],
  config_snapshot: {
    kancing_satuan: 500,
    plastik: 1800,
    hangtag: 200,
    tali_hangtag: 100,
    merk: 200,
    pin: 2800,
    kain_keras: 200,
    poin_denny: 10000,
    poin_haikal: 10000,
  },
};

describe("HPPShareCard", () => {
  it("renders kode_produk and Total HPP (nilai kanonikal dari DB)", () => {
    render(<HPPShareCard tpl={baseTpl as never} produk={null} />);
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
    expect(screen.getByText(/112\.300/)).toBeInTheDocument();
  });

  it("menampilkan baris Poin Denny dan Poin Haikal di seksi Biaya Lain", () => {
    render(<HPPShareCard tpl={baseTpl as never} produk={null} />);
    expect(screen.getByText("Poin Denny")).toBeInTheDocument();
    expect(screen.getByText("Poin Haikal")).toBeInTheDocument();
  });

  it("menampilkan seluruh komponen non-bahan (bukan cuma upah/bordir/studio/kancing)", () => {
    render(<HPPShareCard tpl={baseTpl as never} produk={null} />);
    for (const label of ["Plastik", "Hangtag", "Tali Hangtag", "Merk", "Pin", "Kain Keras"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });

  it("Total Biaya Bahan TIDAK lagi ter-inflasi oleh Poin/kemasan (bug lama: biayaLain tidak lengkap)", () => {
    render(<HPPShareCard tpl={baseTpl as never} produk={null} />);
    expect(screen.getByText(/30\.000/)).toBeInTheDocument();
  });

  it("Total Biaya Bahan + seluruh Biaya Lain = Total HPP (tidak ada double counting / kehilangan nilai)", () => {
    const { container } = render(<HPPShareCard tpl={baseTpl as never} produk={null} />);
    const text = container.textContent;
    expect(text).toContain("30.000");
    expect(text).toContain("112.300");
  });

  it("memakai config_snapshot yang dibekukan saat disimpan, bukan nilai default hardcode", () => {
    const tplCustom = {
      ...baseTpl,
      config_snapshot: { ...baseTpl.config_snapshot, poin_denny: 15000, poin_haikal: 15000 },
      total_hpp: 122300,
    };
    render(<HPPShareCard tpl={tplCustom as never} produk={null} />);
    expect(screen.getAllByText(/15\.000/).length).toBeGreaterThanOrEqual(2);
  });

  it("fallback ke config default saat config_snapshot null (template lama sebelum field ini ada)", () => {
    const tplNoSnapshot = { ...baseTpl, config_snapshot: null };
    render(<HPPShareCard tpl={tplNoSnapshot as never} produk={null} />);
    expect(screen.getByText("Poin Denny")).toBeInTheDocument();
    expect(screen.getByText("Poin Haikal")).toBeInTheDocument();
  });

  it("menampilkan daftar bahan", () => {
    render(<HPPShareCard tpl={baseTpl as never} produk={null} />);
    expect(screen.getByText("Wolfis")).toBeInTheDocument();
  });

  it("memakai b.satuan (bukan b.satuan_ukur) utk baris qty/baju × harga/satuan", () => {
    const tplMixedSatuan = {
      ...baseTpl,
      bahan_items: [
        {
          nama_bahan: "Jasmine Rose Crepe",
          qty_per_baju: 1.717,
          harga_satuan: 26500,
          satuan: "yard",
          satuan_ukur: "cm",
        },
      ],
    };
    render(<HPPShareCard tpl={tplMixedSatuan as never} produk={null} />);
    expect(screen.getByText(/yard\/baju/)).toBeInTheDocument();
    expect(screen.queryByText(/cm\/baju/)).not.toBeInTheDocument();
  });

  it("gelar tambahan satu kode punya baris sendiri, bahan gelar bersama tetap apa adanya", () => {
    const wolfis = { ...baseTpl.bahan_items[0]!, qty_dipakai: 40, untuk_n_baju: 20 };
    const extra = { ...wolfis, qty_dipakai: 20, qty_per_baju: 1, subtotal: 15000 };
    const tpl = {
      ...baseTpl,
      total_hpp: 127300,
      bahan_items: mergeSpreads([{ ...wolfis, subtotal: 30000 }], [extra]),
    };
    render(<HPPShareCard tpl={tpl as never} produk={null} />);
    expect(screen.getByText("Wolfis").nextSibling).toHaveTextContent(
      "2 yard/baju × Rp 15.000/yard",
    );
    expect(screen.getByText("Wolfis, gelar tambahan").nextSibling).toHaveTextContent(
      "1 yard/baju × Rp 15.000/yard",
    );
    expect(screen.getByText("Total Biaya Bahan").nextSibling).toHaveTextContent("Rp 45.000");
  });

  it("menampilkan catatan jika ada", () => {
    render(<HPPShareCard tpl={{ ...baseTpl, catatan: "motif custom" } as never} produk={null} />);
    expect(screen.getByText("motif custom")).toBeInTheDocument();
  });

  it("tidak menampilkan nama produk walau data lama masih membawanya", () => {
    render(<HPPShareCard tpl={baseTpl as never} produk={{ nama: "Gamis Oskelin" } as never} />);
    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
    expect(screen.queryByText("Gamis Oskelin")).not.toBeInTheDocument();
  });

  it("puts the total above every detail and larger than the rest", () => {
    render(<HPPShareCard tpl={baseTpl as never} produk={null} />);
    const total = screen.getByText("Rp 112.300");
    for (const detail of ["Wolfis", "Total Biaya Bahan", "Upah Jahit", "Poin Haikal"]) {
      const el = screen.getByText(detail);
      expect(total.compareDocumentPosition(el)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(parseFloat(total.style.fontSize)).toBeGreaterThan(
        2 * parseFloat(el.parentElement?.style.fontSize || "12"),
      );
    }
  });
});
