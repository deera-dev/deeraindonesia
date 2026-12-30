import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import { createWrapper } from "../../../../../../test/utils.jsx";

vi.mock("../../../shared/confirm/hooks", () => ({ useConfirm: () => vi.fn() }));
const card = (id: number, kode: string, qty: number) => ({
  id: `00000000-0000-4000-8000-${String(id).padStart(12, "0")}`,
  kode_produk: kode,
  size: "Gamis",
  warna: "HITAM",
  qty,
  status: "ready_finishing",
  produksi_batch: { upah_jahit: 20000 },
});
const deposits = { k1: [card(1, "D-01", 12), card(2, "D-02", 10)], k2: [card(3, "D-03", 8)] };
vi.mock("../api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../api")>()),
  fetchJahit: async () => [
    {
      id: "r3",
      karyawan_id: "k3",
      kartu_items: [{ kode: "D-09", jumlah: 5, upah: 20000 }],
      permak_items: [{ keterangan: "RESLETING", jumlah: 1, upah: 5000 }],
      total_upah: 105000,
      karyawan: { nama: "CICI" },
    },
  ],
  fetchJahitSetoran: async (id: "k1" | "k2") => deposits[id] ?? [],
  fetchUpahJahitByKode: async () => ({}),
  fetchUpahJahitHistoryByKode: async () => ({}),
  fetchProdukList: async () => [],
}));

import { useJahitTeamStore } from "../jahitTeamStore";
import TabJahit from "./TabJahit";

const team = [
  { id: "k1", nama: "ANI", tim: "jahit" },
  { id: "k2", nama: "BUDI", tim: "jahit" },
] as never;

beforeEach(() => {
  useJahitTeamStore.setState({ drafts: {} });
  stubScreenWidth(1440);
});
afterEach(() => vi.unstubAllGlobals());

const table = (name: string) => screen.findByRole("table", { name });
const open = () =>
  render(<TabJahit gajianId="g1" karyawanList={team} gajian={{ status: "draft" } as never} />, {
    wrapper: createWrapper(),
  });

describe("team page on a laptop", () => {
  it("shows waiting sewers and the payroll as tables", async () => {
    open();
    const waiting = await table("Sudah setor, belum digaji");
    expect(await within(waiting).findByRole("row", { name: /ANI/ })).toHaveTextContent(
      "ANI222Rp 440.000",
    );
    const paid = await table("Sudah masuk gajian");
    expect(within(paid).getByRole("row", { name: /CICI/ })).toHaveTextContent(
      "CICI1 permak15Rp 105.000",
    );
  });

  it("a row opens that person's cards beside the list, the tick does not", async () => {
    open();
    const waiting = await table("Sudah setor, belum digaji");
    await userEvent.click(await within(waiting).findByRole("checkbox", { name: "Masukkan ANI" }));
    expect(screen.getByRole("checkbox", { name: "Masukkan ANI" })).not.toBeChecked();
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.click(within(waiting).getByText("Rp 440.000"));
    expect(screen.getByRole("dialog", { name: "ANI" })).toHaveTextContent("D-01");
    await userEvent.click(within(waiting).getByRole("button", { name: "Lihat kartu BUDI" }));
    await waitFor(() =>
      expect(screen.getByRole("dialog", { name: "BUDI" })).toHaveTextContent("D-03"),
    );
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });

  it("a payroll row opens its form", async () => {
    open();
    const paid = await table("Sudah masuk gajian");
    await userEvent.click(within(paid).getByText("Rp 105.000"));
    expect(screen.getByRole("dialog", { name: "Edit Tim Jahit" })).toBeInTheDocument();
  });
});
