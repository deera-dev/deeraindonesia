import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import PengirimanCard from "./PengirimanCard";

const basePengiriman = {
  id: "pg1",
  pengiriman_no: "KRM-20260824-123",
  tanggal: "2026-08-24",
  nama_penerima: "Budi Santoso",
  no_telp_penerima: "081234567",
  alamat: "Jl. Mawar No. 1, Jakarta",
  jumlah_karung: 5,
  isi_karung: "Gamis dan mukena campur",
  nama_ekspedisi: "JNE",
};

describe("PengirimanCard", () => {
  it("menampilkan nomor pengiriman & tanggal terformat", () => {
    render(
      <PengirimanCard
        pengiriman={basePengiriman as never}
        onSuratJalan={async () => {}}
        onOldSuratJalan={() => {}}
        onEdit={() => {}}
        onDelete={() => {}}
      />,
    );
    expect(screen.getByText("KRM-20260824-123")).toBeInTheDocument();
    expect(screen.getByText("24 Agustus 2026")).toBeInTheDocument();
  });

  it("menampilkan nama ekspedisi, penerima, no telp, alamat, jumlah karung & isi karung", () => {
    const { container } = render(
      <PengirimanCard
        pengiriman={basePengiriman as never}
        onSuratJalan={async () => {}}
        onOldSuratJalan={() => {}}
        onEdit={() => {}}
        onDelete={() => {}}
      />,
    );
    expect(screen.getByText("Budi Santoso")).toBeInTheDocument();
    expect(screen.getByText("5 karung · JNE")).toBeInTheDocument();
    expect(screen.getByText("081234567, Jl. Mawar No. 1, Jakarta")).toBeInTheDocument();
    expect(screen.getByText("Isi: Gamis dan mukena campur")).toBeInTheDocument();
    expect(container.querySelector("[data-record='pg1']")).not.toBeNull();
  });

  it("no. telp kosong: hanya alamat", () => {
    render(
      <PengirimanCard
        pengiriman={{ ...basePengiriman, no_telp_penerima: null } as never}
        onSuratJalan={async () => {}}
        onOldSuratJalan={() => {}}
        onEdit={() => {}}
        onDelete={() => {}}
      />,
    );
    expect(screen.getByText("Jl. Mawar No. 1, Jakarta")).toBeInTheDocument();
  });

  it("alamat kosong: hanya no. telp", () => {
    render(
      <PengirimanCard
        pengiriman={{ ...basePengiriman, alamat: null } as never}
        onSuratJalan={async () => {}}
        onOldSuratJalan={() => {}}
        onEdit={() => {}}
        onDelete={() => {}}
      />,
    );
    expect(screen.getByText("081234567")).toBeInTheDocument();
  });

  it("memanggil onSuratJalan saat tombol 'Surat Jalan' diklik", async () => {
    const user = userEvent.setup();
    const onSuratJalan = vi.fn();
    render(
      <PengirimanCard
        pengiriman={basePengiriman as never}
        onSuratJalan={onSuratJalan}
        onOldSuratJalan={() => {}}
        onEdit={() => {}}
        onDelete={() => {}}
      />,
    );
    await user.click(screen.getByText("Surat Jalan"));
    expect(onSuratJalan).toHaveBeenCalledWith(basePengiriman);
  });

  it("memanggil onEdit saat 'Edit' di menu diklik", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(
      <PengirimanCard
        pengiriman={basePengiriman as never}
        onSuratJalan={async () => {}}
        onOldSuratJalan={() => {}}
        onEdit={onEdit}
        onDelete={() => {}}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Menu KRM-20260824-123" }));
    await user.click(screen.getByText("Edit"));
    expect(onEdit).toHaveBeenCalledWith(basePengiriman);
  });

  it("memanggil onDelete saat 'Hapus' di menu diklik", async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    render(
      <PengirimanCard
        pengiriman={basePengiriman as never}
        onSuratJalan={async () => {}}
        onOldSuratJalan={() => {}}
        onEdit={() => {}}
        onDelete={onDelete}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Menu KRM-20260824-123" }));
    await user.click(screen.getByText("Hapus"));
    expect(onDelete).toHaveBeenCalledWith(basePengiriman);
  });
});
