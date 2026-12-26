import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import JahitColumn from "./JahitColumn";

const cards = [
  {
    id: "c1",
    kode_produk: "D-01-OSK",
    nama_produk: "Gamis A",
    size: "Midi",
    warna: "HITAM",
    qty: 5,
    status: "belum_assign",
  },
  {
    id: "c2",
    kode_produk: "D-02-OSK",
    nama_produk: "Gamis B",
    size: "Gamis",
    warna: "PUTIH",
    qty: 3,
    status: "belum_assign",
  },
];

describe("JahitColumn", () => {
  it("menampilkan label dan jumlah kartu", () => {
    render(<JahitColumn label="Belum Assign" cards={cards as never} />);
    expect(screen.getByText("Belum Assign")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
    expect(screen.getByText("D-02-OSK")).toBeInTheDocument();
  });

  it("menampilkan pesan kosong kalau tidak ada kartu", () => {
    render(<JahitColumn label="On Progress" cards={[]} />);
    expect(screen.getByText("Belum ada kartu.")).toBeInTheDocument();
    expect(screen.getByText("0")).toBeInTheDocument();
  });
});

describe("JahitColumn — pengelompokan per kode", () => {
  const sameKodeCards = [
    {
      id: "c1",
      kode_produk: "D-053-LBR",
      nama_produk: "Brukat Bordir",
      size: "Midi",
      warna: "COKLAT MUDA",
      qty: 15,
      status: "belum_assign",
    },
    {
      id: "c2",
      kode_produk: "D-053-LBR",
      nama_produk: "Brukat Bordir",
      size: "Midi",
      warna: "COKLAT TUA",
      qty: 12,
      status: "belum_assign",
    },
    {
      id: "c3",
      kode_produk: "D-053-LBR",
      nama_produk: "Brukat Bordir",
      size: "Midi",
      warna: "UNGU",
      qty: 8,
      status: "belum_assign",
    },
  ];

  it("kode yang sama cuma tampil SEKALI sbg header grup, bukan diulang per kartu", () => {
    render(<JahitColumn label="Belum Assign" cards={sameKodeCards as never} />);
    expect(screen.getAllByText("D-053-LBR")).toHaveLength(1);
    expect(screen.getAllByText("Brukat Bordir")).toHaveLength(1);
  });

  it("header grup menampilkan total qty gabungan semua kartu di kode itu", () => {
    render(<JahitColumn label="Belum Assign" cards={sameKodeCards as never} />);
    expect(screen.getByText("35 pcs")).toBeInTheDocument();
  });

  it("tiap baris size/warna tetap tampil & tombol cetak kartu tetap jalan per kartu", async () => {
    const onPrint = vi.fn();
    const user = userEvent.setup();
    render(<JahitColumn label="Belum Assign" cards={sameKodeCards as never} onPrint={onPrint} />);
    expect(screen.getByText("Midi · COKLAT MUDA")).toBeInTheDocument();
    expect(screen.getByText("Midi · COKLAT TUA")).toBeInTheDocument();
    expect(screen.getByText("Midi · UNGU")).toBeInTheDocument();
    const buttons = screen.getAllByText(/Cetak Kartu/);
    expect(buttons).toHaveLength(3);
    await user.click(buttons[1]);
    expect(onPrint).toHaveBeenCalledWith(sameKodeCards[1]);
  });

  it("kode berbeda tetap jadi grup terpisah", () => {
    render(<JahitColumn label="Belum Assign" cards={cards as never} />);
    expect(screen.getAllByText("D-01-OSK")).toHaveLength(1);
    expect(screen.getAllByText("D-02-OSK")).toHaveLength(1);
  });
});

describe("JahitColumn — cetak semua kartu per grup kode", () => {
  const sameKodeCards = [
    {
      id: "c1",
      kode_produk: "D-053-LBR",
      nama_produk: "Brukat Bordir",
      size: "Midi",
      warna: "COKLAT MUDA",
      qty: 15,
      status: "belum_assign",
    },
    {
      id: "c2",
      kode_produk: "D-053-LBR",
      nama_produk: "Brukat Bordir",
      size: "Midi",
      warna: "COKLAT TUA",
      qty: 12,
      status: "belum_assign",
    },
    {
      id: "c3",
      kode_produk: "D-053-LBR",
      nama_produk: "Brukat Bordir",
      size: "Midi",
      warna: "UNGU",
      qty: 8,
      status: "belum_assign",
    },
  ];

  it("tidak tampil kalau onPrintGroup tidak diberikan", () => {
    render(<JahitColumn label="Belum Assign" cards={sameKodeCards as never} />);
    expect(screen.queryByText(/Cetak Semua Kartu/)).not.toBeInTheDocument();
  });

  it("tampil dengan jumlah kartu di grup itu, klik memanggil onPrintGroup dengan semua kartu grup tsb", async () => {
    const onPrintGroup = vi.fn();
    const user = userEvent.setup();
    render(
      <JahitColumn
        label="Belum Assign"
        cards={sameKodeCards as never}
        onPrintGroup={onPrintGroup}
      />,
    );
    const button = screen.getByText("🖶 Cetak Semua Kartu (3)");
    await user.click(button);
    expect(onPrintGroup).toHaveBeenCalledWith(sameKodeCards);
  });

  it("tiap grup kode punya tombol cetak semua sendiri-sendiri", () => {
    const onPrintGroup = vi.fn();
    render(<JahitColumn label="Belum Assign" cards={cards as never} onPrintGroup={onPrintGroup} />);
    expect(screen.getAllByText(/Cetak Semua Kartu/)).toHaveLength(2);
  });
});

describe("JahitColumn — visibility (mobile tab switcher)", () => {
  it("active=true (default): tidak ada class 'hidden' di container", () => {
    render(<JahitColumn label="Belum Assign" cards={cards as never} />);
    const container = screen.getByText("Belum Assign").closest("div.bg-aurum-surface-raised");
    expect(container!.className).toContain("block");
    expect(container!.className).not.toMatch(/(^|\s)hidden(\s|$)/);
  });

  it("active=false: container dapat class 'hidden' (disembunyikan di mobile) tapi tetap 'md:block'", () => {
    render(<JahitColumn label="On Progress" cards={cards as never} active={false} />);
    const container = screen.getByText("On Progress").closest("div.bg-aurum-surface-raised");
    expect(container!.className).toMatch(/(^|\s)hidden(\s|$)/);
    expect(container!.className).toContain("md:block");
  });
});

describe("JahitColumn — tandai selesai semua per grup kode", () => {
  it("tidak tampil tanpa onMarkGroupDone", () => {
    render(<JahitColumn label="Belum Diterima" cards={cards as never} />);
    expect(screen.queryByText(/Tandai Selesai Semua/)).not.toBeInTheDocument();
  });

  it("klik memanggil onMarkGroupDone dgn grup kode itu", async () => {
    const onMarkGroupDone = vi.fn();
    const user = userEvent.setup();
    render(
      <JahitColumn
        label="Belum Diterima"
        cards={cards as never}
        onMarkGroupDone={onMarkGroupDone}
      />,
    );
    const buttons = screen.getAllByText("✓ Tandai Selesai Semua (1)");
    expect(buttons).toHaveLength(2);
    await user.click(buttons[0]);
    expect(onMarkGroupDone).toHaveBeenCalledWith(
      expect.objectContaining({ kode: "D-01-OSK", cards: [cards[0]], totalQty: 5 }),
    );
  });
});
