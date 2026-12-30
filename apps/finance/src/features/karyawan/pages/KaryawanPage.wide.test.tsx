import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";

const toggle = vi.hoisted(() => vi.fn());
vi.mock("../../../shared/confirm/hooks", () => ({ useConfirm: () => async () => true }));
vi.mock("../../../shared/components/FinanceLayout", () => ({
  default: ({ children }) => <div>{children}</div>,
}));
vi.mock("../components/KaryawanForm", () => ({ default: ({ initial }) => <p>{initial.id}</p> }));
vi.mock("../hooks", () => ({
  useKaryawanList: () => ({
    karyawan: [
      { id: "k1", nama: "BUDI", tim: "jahit", aktif: true, nama_bank: "BCA", no_rekening: "123" },
      { id: "k2", nama: "ANI", tim: "qc", aktif: true },
    ],
    loading: false,
  }),
  useToggleKaryawanAktif: () => toggle,
}));

import { splitTeams } from "../utils";
import KaryawanPage from "./KaryawanPage";

beforeEach(() => stubScreenWidth(1440));
afterEach(() => vi.unstubAllGlobals());

describe("KaryawanPage on a laptop", () => {
  it("shows the teams in two tables; a row opens the form, the menu keeps its action", async () => {
    render(<KaryawanPage />);
    expect(screen.getAllByRole("table")).toHaveLength(2);
    expect(screen.getByRole("row", { name: /BUDI/ })).toHaveTextContent("BCA 123");
    await userEvent.click(screen.getByText("Belum ada rekening"));
    expect(screen.getByText("k2")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Menu BUDI" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Non-aktifkan" }));
    expect(toggle).toHaveBeenCalledWith(expect.objectContaining({ id: "k1" }));
  });

  it("cuts the teams where both columns get about the same height", () => {
    const teams: [string, number[]][] = [
      ["potong", [1, 2, 3]],
      ["jahit", [1, 2, 3, 4, 5, 6]],
      ["qc", [1, 2, 3]],
      ["kreatif", [1, 2, 3]],
    ];
    expect(splitTeams(teams).map((part) => part.map(([tim]) => tim))).toEqual([
      ["potong", "jahit"],
      ["qc", "kreatif"],
    ]);
    expect(splitTeams(teams.slice(0, 1))).toHaveLength(1);
  });
});
