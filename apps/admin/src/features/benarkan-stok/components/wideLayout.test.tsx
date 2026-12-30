import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import { TestRouter } from "../../../shared/testing/TestRouter";

vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));

const item = (kode: string, extra = {}) => ({
  id: `${kode}|Midi`,
  kode,
  size: "Midi",
  multiSize: false,
  image: null,
  stok: 10,
  terjual: 2,
  retur: 0,
  dikirim: 0,
  produksi: 8,
  sudahLaku: 2,
  target: 6,
  deficit: 4,
  sisaKurang: 0,
  hasilAkhir: 6,
  hanyaGudang: true,
  pakaiPola: true,
  changes: [{ warna: "HITAM", location: "gudang", from: 10, to: 6 }],
  ambil: [{ loc: "gudang", total: 4, warna: [{ warna: "HITAM", jumlah: 4 }] }],
  warna: [],
  ...extra,
});
const list = {
  perluDibenarkan: [item("D-01-OSK"), item("D-02-OSK", { produksi: 9 })],
  perluDicek: [item("D-03-OSK", { target: -1, changes: [], ambil: [], produksi: 1 })],
  loading: false,
  refreshing: false,
  error: null,
  reload: vi.fn(),
};
vi.mock("../hooks", () => ({
  useBenarkanStokList: () => list,
  useApplyBenarkanStokMassal: () => ({ apply: vi.fn(), applying: false }),
}));

const { default: BenarkanStokPage } = await import("./BenarkanStokPage");

beforeEach(() => {
  stubScreenWidth(1440);
  render(
    <TestRouter>
      <BenarkanStokPage />
    </TestRouter>,
  );
});
afterEach(() => vi.unstubAllGlobals());

it("shows the surplus as a table; a tick takes a row out of the total", () => {
  const tick = screen.getByRole("checkbox", { name: "Pilih D-01-OSK" });
  expect(tick.closest("tr")).toHaveTextContent("10 → 6");
  expect(tick.closest("tr")).toHaveTextContent("Gudang −4: Hitam 4");
  expect(screen.getByText("Kurang 8 pcs")).toBeInTheDocument();
  fireEvent.click(tick);
  expect(tick).not.toBeChecked();
  expect(screen.getByText("Kurang 4 pcs")).toBeInTheDocument();
  expect(screen.queryByRole("checkbox", { name: "Pilih D-03-OSK" })).toBeNull();
});

it("the detail stands beside the table and follows the row", () => {
  fireEvent.click(screen.getByRole("button", { name: "Rincian D-01-OSK" }));
  expect(screen.getByRole("dialog", { name: "D-01-OSK" })).toHaveTextContent("Produksi 8");
  expect(document.documentElement.dataset.dock).toBe("default");
  fireEvent.click(screen.getByRole("button", { name: "Rincian D-02-OSK" }));
  expect(screen.getByRole("dialog", { name: "D-02-OSK" })).toHaveTextContent("Produksi 9");
  expect(screen.queryByRole("dialog", { name: "D-01-OSK" })).toBeNull();
});
