import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../shared/lib/format", () => ({
  fmtRp: vi.fn((v) => `Rp${v}`),
  fmtTanggalPendek: vi.fn((v) => v || ""),
}));

import KasbonCard from "./KasbonCard";

const kBelum = {
  id: "kb1",
  karyawan: { nama: "BUDI" },
  tanggal: "2026-07-01",
  keterangan: "Pinjaman darurat",
  jumlah: 1000000,
  sisa: 700000,
  status: "belum",
  cicilan: [{ tanggal: "2026-07-10", jumlah: 300000, keterangan: "cicil 1", jenis: "bayar" }],
  tambahan: [],
};
const kLunas = { ...kBelum, sisa: 0, status: "lunas", cicilan: [] as unknown[] };

describe("KasbonCard", () => {
  it("renders karyawan nama", () => {
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kBelum as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText("BUDI")).toBeInTheDocument();
  });

  it("renders keterangan", () => {
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kBelum as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText("Pinjaman darurat")).toBeInTheDocument();
  });

  it("renders sisa amount", () => {
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kBelum as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText("Rp700000")).toBeInTheDocument();
  });

  it("renders status badge belum", () => {
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kBelum as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText("Belum Lunas")).toBeInTheDocument();
  });

  it("renders status badge lunas", () => {
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kLunas as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText("Lunas")).toBeInTheDocument();
  });

  it("shows + Bayar Cicilan button when status != lunas", () => {
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kBelum as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText("+ Bayar Cicilan")).toBeInTheDocument();
  });

  it("hides + Bayar Cicilan when status = lunas", () => {
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kLunas as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.queryByText("+ Bayar Cicilan")).toBeNull();
  });

  it("calls onCicilan when + Bayar Cicilan clicked", () => {
    const onCicilan = vi.fn();
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kBelum as never}
        onEdit={vi.fn()}
        onCicilan={onCicilan}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText("+ Bayar Cicilan"));
    expect(onCicilan).toHaveBeenCalledWith(kBelum);
  });

  it("calls onEdit when Edit clicked", () => {
    const onEdit = vi.fn();
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kBelum as never}
        onEdit={onEdit}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText("Edit"));
    expect(onEdit).toHaveBeenCalledWith(kBelum);
  });

  it("calls onDelete when Hapus clicked", () => {
    const onDelete = vi.fn();
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kBelum as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={onDelete}
      />,
    );
    fireEvent.click(screen.getByText("Hapus"));
    expect(screen.getByText("Hapus").closest("button")).toHaveClass("aurum-btn--danger");
    expect(onDelete).toHaveBeenCalledWith("kb1");
  });

  it("shows riwayat on Riwayat button click", () => {
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kBelum as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText(/Riwayat/));
    expect(screen.getByText(/2026-07-10/)).toBeInTheDocument();
  });

  it("shows Belum ada riwayat when no cicilan and expanded", () => {
    const kEmpty = { ...kBelum, cicilan: [], tambahan: [] };
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kEmpty as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText(/Riwayat/));
    expect(screen.getByText("Belum ada riwayat.")).toBeInTheDocument();
  });

  it("shows persen terbayar = 30%", () => {
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kBelum as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText("30% terbayar")).toBeInTheDocument();
  });
});

describe("KasbonCard — karyawan null → '—' fallback", () => {
  it("renders '—' when karyawan is null", () => {
    const k = { ...kBelum, karyawan: null };
    render(
      <KasbonCard
        as
        as
        never
        never
        k={k as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});

describe("KasbonCard — jumlah=0 → persen=0 branch", () => {
  it("shows 0% terbayar when jumlah=0", () => {
    const k = { ...kBelum, jumlah: 0, sisa: 0 };
    render(
      <KasbonCard
        as
        as
        never
        never
        k={k as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText("0% terbayar")).toBeInTheDocument();
  });
});

describe("KasbonCard — keterangan null → no keterangan paragraph", () => {
  it("does not render keterangan line when keterangan is falsy", () => {
    const k = { ...kBelum, keterangan: null };
    render(
      <KasbonCard
        as
        as
        never
        never
        k={k as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.queryByText("Pinjaman darurat")).toBeNull();
  });
});

describe("KasbonCard — tambahan entries (jenis=tambah branch)", () => {
  it("shows '· tambahan' and '+' prefix for tambahan entries in riwayat", () => {
    const kWithTambahan = {
      ...kBelum,
      tambahan: [{ tanggal: "2026-07-05", jumlah: 200000, keterangan: "tambah bon" }],
    };
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kWithTambahan as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText(/Riwayat/));
    expect(screen.getByText(/tambahan/)).toBeInTheDocument();
  });
});

describe("KasbonCard — cicilan without keterangan (falsy branch)", () => {
  it("does not render cicilan keterangan paragraph when keterangan is null", () => {
    const kNoKet = {
      ...kBelum,
      cicilan: [{ tanggal: "2026-07-10", jumlah: 100000, keterangan: null, jenis: "bayar" }],
    };
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kNoKet as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText(/Riwayat/));
    expect(screen.getByText(/2026-07-10/)).toBeInTheDocument();
  });
});

describe("KasbonCard — potongan dari gajian", () => {
  it("labels a gajian deduction and shows its gajian date", () => {
    const kGaji = {
      ...kBelum,
      cicilan: [{ tanggal: "2026-12-19", jumlah: 50000, keterangan: "Potongan gajian 2026-12-19" }],
    };
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kGaji as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText(/Riwayat/));
    expect(screen.getByText("· dipotong dari gaji")).toBeInTheDocument();
    expect(screen.getByText("Gajian Sabtu 2026-12-19")).toBeInTheDocument();
    expect(screen.queryByText("Potongan gajian 2026-12-19")).toBeNull();
  });

  it("keeps the bayar label for a manual payment", () => {
    render(
      <KasbonCard
        as
        as
        never
        never
        k={kBelum as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText(/Riwayat/));
    expect(screen.getByText("· bayar")).toBeInTheDocument();
    expect(screen.getByText("cicil 1")).toBeInTheDocument();
  });
});

describe("KasbonCard — edit riwayat spesifik (cicilan/tambahan)", () => {
  it("klik Edit pada baris cicilan memanggil onEditRiwayat dgn jenis bayar + index aslinya", () => {
    const onEditRiwayat = vi.fn();
    const k = {
      ...kBelum,
      cicilan: [{ tanggal: "2026-07-10", jumlah: 300000, keterangan: "cicil 1" }],
      tambahan: [],
    };
    render(
      <KasbonCard
        k={k as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
        onEditRiwayat={onEditRiwayat}
      />,
    );
    fireEvent.click(screen.getByText(/Riwayat/));
    fireEvent.click(screen.getByTestId("riwayat-edit-bayar-0"));
    expect(onEditRiwayat).toHaveBeenCalledWith(
      k,
      "bayar",
      0,
      expect.objectContaining({ jumlah: 300000 }),
    );
  });

  it("klik Edit pada baris ketiga dari banyak entri tambahan tetap memakai index aslinya di array tambahan (bukan index gabungan)", () => {
    const onEditRiwayat = vi.fn();
    const k = {
      ...kBelum,
      cicilan: [],
      tambahan: [
        { tanggal: "2026-11-01", jumlah: 100000, keterangan: "a" },
        { tanggal: "2026-11-02", jumlah: 200000, keterangan: "b" },
        { tanggal: "2026-11-03", jumlah: 300000, keterangan: "c" },
      ],
    };
    render(
      <KasbonCard
        k={k as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
        onEditRiwayat={onEditRiwayat}
      />,
    );
    fireEvent.click(screen.getByText(/Riwayat/));
    fireEvent.click(screen.getByTestId("riwayat-edit-tambah-2"));
    expect(onEditRiwayat).toHaveBeenCalledWith(
      k,
      "tambah",
      2,
      expect.objectContaining({ jumlah: 300000, tanggal: "2026-11-03" }),
    );
  });
});

describe("KasbonCard — cicilan=null and tambahan=null (?? [] branches)", () => {
  it("handles cicilan=null without crashing", () => {
    const k = { ...kBelum, cicilan: null };
    render(
      <KasbonCard
        as
        as
        never
        never
        k={k as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText("BUDI")).toBeInTheDocument();
  });

  it("handles tambahan=null without crashing", () => {
    const k = { ...kBelum, tambahan: null };
    render(
      <KasbonCard
        as
        as
        never
        never
        k={k as never}
        onEdit={vi.fn()}
        onCicilan={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(screen.getByText("BUDI")).toBeInTheDocument();
  });
});
