import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";

vi.mock("./JadwalKalender", () => ({ default: () => <div>Kalender</div> }));
vi.mock("./TripDetailModal", () => ({ default: () => null }));
vi.mock("./TripFormModal", () => ({ default: () => null }));

const TRIP = {
  id: "t1",
  nama: "Pantura",
  tanggal_mulai: "2020-01-01",
  tanggal_selesai: "2020-01-02",
  status: "berjalan",
  daerah: [],
  peserta: [],
  toko: [],
  sampel: [],
  biaya: [],
  modal_awal: 0,
};
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return { ...utils, useTripsQuery: () => ({ data: [TRIP], isLoading: false, isError: false }) };
});

const { default: JadwalTab } = await import("./JadwalTab");

afterEach(() => vi.unstubAllGlobals());

describe("JadwalTab on a wide screen", () => {
  it("puts the calendar first and the running trip with the list beside it", () => {
    stubScreenWidth(1440);
    render(<JadwalTab tokoList={[]} daerahOptions={[]} />);
    const card = screen.getByRole("region", { name: "Jadwal berjalan Pantura" });
    const button = screen.getByRole("button", { name: "+ Buat Jadwal" });
    expect(
      screen.getByText("Kalender").compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(card.parentElement).toContainElement(button);
  });
});
