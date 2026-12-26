import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./JadwalKalender", () => ({ default: () => <div>Kalender</div> }));
vi.mock("./TripDetailModal", () => ({ default: () => null }));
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
        status: "berjalan",
        daerah: [],
        peserta: [],
        toko: [],
        sampel: [],
        biaya: [],
      },
    ];
    render(<JadwalTab tokoList={[]} daerahOptions={[]} />);
    expect(screen.getByText("Ngorder Pantura")).toBeInTheDocument();
    expect(screen.getByText("Berjalan")).toBeInTheDocument();
  });
});
