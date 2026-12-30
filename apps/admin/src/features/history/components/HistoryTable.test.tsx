import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";

vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));
vi.mock("../../../shared/components/GroupChips", () => ({ default: () => null }));

const entry = (over: object) => ({
  id: "1",
  action: "edit",
  category: "produk",
  kode: "D-01",
  nama: null,
  changed_at: "2024-01-15T10:00:00Z",
  user_name: "Wulan",
  snapshot: { bahan: "Satin" },
  before_snapshot: { bahan: "Katun" },
  ...over,
});
const HISTORY = [
  entry({}),
  entry({ id: "2", kode: "D-02", snapshot: { bahan: "Ceruty" } }),
  entry({ id: "3", kode: "D-03", snapshot: null, before_snapshot: null }),
];
const deleteMock = vi.fn().mockResolvedValue(undefined);
vi.mock("../hooks", () => ({
  useHistory: () => ({ history: HISTORY, loading: false, error: null, reload: vi.fn() }),
  useDeleteHistory: () => deleteMock,
}));

const { default: HistoryPage } = await import("./HistoryPage");

beforeEach(() => stubScreenWidth(1440));
afterEach(() => vi.unstubAllGlobals());

describe("HistoryPage on a wide screen", () => {
  it("shows what changed and who did it in a table per day", () => {
    render(<HistoryPage />);
    const row = screen.getByRole("row", { name: /D-01/ });
    expect(row).toHaveTextContent("Edit Produk");
    expect(row).toHaveTextContent("Bahan: Katun → Satin");
    expect(row).toHaveTextContent("Wulan");
    expect(screen.getByRole("rowheader", { name: /2024/ })).toHaveTextContent("3 perubahan");
  });

  it("another row swaps the detail, a row without details opens nothing", () => {
    render(<HistoryPage />);
    fireEvent.click(screen.getByText("D-03"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("D-01"));
    expect(screen.getByRole("dialog", { name: "D-01" })).toBeInTheDocument();
    fireEvent.click(screen.getByText("D-02"));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByRole("dialog", { name: "D-02" })).toHaveTextContent("Ceruty");
  });

  it("deletes from the row's menu", async () => {
    render(<HistoryPage />);
    const row = screen.getByRole("row", { name: /D-02/ });
    fireEvent.click(within(row).getByRole("button", { name: "Menu entri D-02" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Hapus entri" }));
    fireEvent.click(await screen.findByRole("button", { name: "Hapus" }));
    expect(deleteMock).toHaveBeenCalledWith("2");
  });
});
