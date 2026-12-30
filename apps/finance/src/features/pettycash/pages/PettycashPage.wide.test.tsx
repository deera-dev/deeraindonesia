import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";

vi.mock("../../../shared/confirm/hooks", () => ({ useConfirm: () => vi.fn() }));
vi.mock("../../../shared/components/FinanceLayout", () => ({
  default: ({ children }) => <div>{children}</div>,
}));
vi.mock("../components/PettycashForm", () => ({
  default: ({ initial, jenis }) => <p>form {initial?.id ?? jenis}</p>,
}));
vi.mock("../hooks", () => ({
  usePettycashAll: () => ({
    rows: [
      {
        id: "pc1",
        tanggal: "2026-01-05",
        jenis: "isi",
        kategori: "Lainnya",
        keterangan: "ISI KAS",
        jumlah: 300000,
      },
      {
        id: "pc2",
        tanggal: "2026-01-05",
        jenis: "keluar",
        kategori: "Operasional",
        keterangan: "JARUM",
        jumlah: 50000,
      },
    ],
    saldo: 250000,
    loading: false,
    loadError: null,
  }),
  useDeletePettycash: () => vi.fn(),
}));

import PettycashPage from "./PettycashPage";

beforeEach(() => stubScreenWidth(1440));
afterEach(() => vi.unstubAllGlobals());

describe("PettycashPage on a laptop", () => {
  it("shows money in and out in their own columns, per day", async () => {
    render(<PettycashPage />);
    expect(screen.getByRole("rowheader", { name: /\+Rp 250\.000/ })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /JARUM/ })).toHaveTextContent(
      "JARUMOperasional−Rp 50.000Ubah",
    );
    await userEvent.click(screen.getByText("+Rp 300.000"));
    expect(screen.getByText("form pc1")).toBeInTheDocument();
  });

  it("has the two buttons once, beside the balance", async () => {
    render(<PettycashPage />);
    await userEvent.click(screen.getByRole("button", { name: "Catat pengeluaran" }));
    expect(screen.getByText("form keluar")).toBeInTheDocument();
    expect(document.querySelector("[data-bar-page=true]")).toBeNull();
  });
});
