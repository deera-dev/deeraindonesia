import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";

vi.mock("../../../shared/confirm/hooks", () => ({ useConfirm: () => vi.fn() }));
vi.mock("../../../shared/components/FinanceLayout", () => ({
  default: ({ children }) => <div>{children}</div>,
}));
vi.mock("../../karyawan/hooks", () => ({
  useKaryawanAktif: () => ({ karyawan: [], loading: false }),
}));
vi.mock("../components/CicilanModal", () => ({
  default: ({ kasbon }) => <p>bayar {kasbon.karyawan.nama}</p>,
}));

const kasbon = (id: string, nama: string, over = {}) => ({
  id,
  karyawan: { nama },
  tanggal: "2026-12-01",
  keterangan: `catatan ${nama}`,
  jumlah: 1000000,
  sisa: 700000,
  status: "belum",
  cicilan: [{ tanggal: "2026-12-12", jumlah: 300000, keterangan: null }],
  tambahan: [],
  ...over,
});
vi.mock("../hooks", () => ({
  useKasbonList: () => ({
    rows: [kasbon("kb1", "BUDI"), kasbon("kb2", "ANI", { sisa: 250000 })],
    loading: false,
  }),
  useDeleteKasbon: () => vi.fn(),
}));

import KasbonPage from "./KasbonPage";

beforeEach(() => stubScreenWidth(1440));
afterEach(() => vi.unstubAllGlobals());

const row = (nama: string) => screen.getByRole("row", { name: new RegExp(nama) });

describe("KasbonPage on a laptop", () => {
  it("lines everyone up in a table", () => {
    render(<KasbonPage />);
    expect(row("ANI")).toHaveTextContent("Rp 1.000.00075%Rp 250.000bayar 12 Des 2026");
    expect(within(row("BUDI")).getByRole("progressbar")).toHaveAttribute("aria-valuenow", "30");
  });

  it("keeps the history beside the table, and another row swaps it", async () => {
    render(<KasbonPage />);
    await userEvent.click(row("BUDI"));
    expect(screen.getByRole("dialog", { name: "BUDI" })).toHaveTextContent("catatan BUDI");
    expect(document.documentElement.dataset.dock).toBe("default");
    await userEvent.click(row("ANI"));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByRole("dialog", { name: "ANI" })).toHaveTextContent("catatan ANI");
  });

  it("Bayar on a row opens the payment, not the history", async () => {
    render(<KasbonPage />);
    await userEvent.click(screen.getByRole("button", { name: "Bayar kasbon ANI" }));
    expect(screen.getByText("bayar ANI")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
