import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./JadwalKalender", () => ({ default: () => <div>Kalender</div> }));
vi.mock("./TripDetailModal", () => ({
  default: ({ tripId, initialTab }) => (
    <div>
      Detail {tripId} {initialTab}
    </div>
  ),
}));
vi.mock("./TripFormModal", () => ({
  default: ({ initial }) => <div>{initial ? "Form Ubah" : "Form Buat"}</div>,
}));

const tripsState = { data: [] as unknown[], isLoading: false, isError: false };
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return { ...utils, useTripsQuery: () => tripsState };
});

const { default: JadwalTab } = await import("./JadwalTab");

beforeEach(() => {
  Object.assign(tripsState, { data: [], isLoading: false, isError: false });
});

describe("JadwalTab", () => {
  it("bulan kosong menampilkan pesan dan tombol Buat Jadwal", () => {
    render(<JadwalTab tokoList={[]} daerahOptions={[]} />);
    expect(screen.getByText("Belum ada jadwal di bulan ini.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "+ Buat Jadwal" }));
    expect(screen.getByText("Form Buat")).toBeInTheDocument();
  });

  it("gagal memuat memberi pesan ramah tanpa nama file migrasi", () => {
    Object.assign(tripsState, { isError: true, error: new Error("relation does not exist") });
    render(<JadwalTab tokoList={[]} daerahOptions={[]} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Jadwal gagal dimuat");
    expect(screen.queryByText(/migrasi/)).not.toBeInTheDocument();
  });

  it("kartu jadwal menampilkan status sebagai label", () => {
    const now = new Date();
    const d = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-15`;
    tripsState.data = [
      {
        id: "t1",
        nama: "Ngorder Pantura",
        tanggal_mulai: d,
        tanggal_selesai: d,
        status: "selesai",
        daerah: [],
        peserta: [],
        toko: [],
        sampel: [],
        biaya: [],
      },
    ];
    render(<JadwalTab tokoList={[]} daerahOptions={[]} />);
    expect(screen.getByText("Ngorder Pantura")).toBeInTheDocument();
    expect(screen.getByText("Selesai")).toBeInTheDocument();
  });

  describe("jadwal yang lagi jalan", () => {
    const trip = (over: object) => ({
      id: "t1",
      nama: "Pantura",
      tanggal_mulai: "2020-01-01",
      tanggal_selesai: "2020-01-02",
      status: "berjalan",
      daerah: [],
      peserta: [],
      toko: [
        { toko_id: "a", nama: "A", daerah: "", dikunjungi: true, link: "" },
        { toko_id: "b", nama: "B", daerah: "", dikunjungi: false, link: "" },
      ],
      sampel: [],
      biaya: [{ id: "x", tanggal: "2020-01-01", kategori: "tol", jumlah: 150000, catatan: "" }],
      modal_awal: 500000,
      ...over,
    });

    it("ada di atas kalender, sekali saja, dengan toko dan sisa modal", () => {
      tripsState.data = [trip({})];
      render(<JadwalTab tokoList={[]} daerahOptions={[]} />);
      const card = screen.getByRole("region", { name: "Jadwal berjalan Pantura" });
      expect(
        card.compareDocumentPosition(screen.getByText("Kalender")) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(card).toHaveTextContent("Toko 1 dari 2");
      expect(card).toHaveTextContent("Sisa modal Rp 350.000");
      expect(screen.getAllByText("Pantura")).toHaveLength(1);
    });

    it("Lihat toko dan + Biaya membuka bagiannya langsung", () => {
      tripsState.data = [trip({})];
      render(<JadwalTab tokoList={[]} daerahOptions={[]} />);
      fireEvent.click(screen.getByRole("button", { name: "Lihat toko" }));
      expect(screen.getByText("Detail t1 toko")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "+ Biaya" }));
      expect(screen.getByText("Detail t1 biaya")).toBeInTheDocument();
    });

    it("rencana lama yang bukan hari ini tidak ikut disematkan", () => {
      tripsState.data = [trip({ status: "rencana" }), trip({ id: "t2", status: "batal" })];
      render(<JadwalTab tokoList={[]} daerahOptions={[]} />);
      expect(screen.queryByRole("region")).not.toBeInTheDocument();
    });
  });
});
