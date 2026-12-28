import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { Search } from "lucide-react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SearchPlace, SearchResults } from "../../features/search/hooks";
import { useRecentStore, useSearchStore } from "../../features/search/store";

const navigate = vi.fn().mockResolvedValue(undefined);
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("../../features/auth/hooks", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("../../hooks/useBackButtonClose", () => ({ useBackButtonClose: vi.fn() }));

import { GlobalSearch, SearchButton, SearchField } from "./index";

const run = vi.fn();
const PLACES: SearchPlace[] = [
  {
    id: "transfer",
    title: "Transfer Stok",
    detail: "Produk & Stok",
    words: "pindah",
    Icon: Search,
    target: { page: "/stok/transfer" },
    quick: true,
  },
  { id: "theme", title: "Pakai mode gelap", words: "tema", Icon: Search, run },
];

let results: SearchResults;
const NOTHING: SearchResults = { groups: [], loading: false, failed: false };
const customer = (n: number) => ({
  key: `customer-${n}`,
  title: `Siti ${n}`,
  Icon: Search,
  target: { page: "/penjualan/pelanggan", open: `p${n}` },
});
const customers = (count: number) => ({
  key: "customer",
  label: "Pelanggan",
  items: Array.from({ length: count }, (_, i) => customer(i + 1)),
});

const screenWithSearch = () => (
  <>
    <SearchButton />
    <GlobalSearch places={PLACES} useResults={() => results} examples="Contoh: kode produk." />
  </>
);
function openSearch() {
  const view = render(screenWithSearch());
  fireEvent.click(screen.getByRole("button", { name: "Cari apa saja" }));
  return view;
}
const input = () => screen.getByRole("combobox", { name: "Cari apa saja" });
function type(value: string) {
  fireEvent.change(input(), { target: { value } });
  act(() => vi.advanceTimersByTime(300));
}
const options = () => screen.queryAllByRole("option").map((o) => o.textContent);

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  results = NOTHING;
  useRecentStore.setState({ owner: null, items: [] });
  useSearchStore.setState({ isOpen: false, isReady: false, hasHeaderButton: false, target: null });
});
afterEach(() => vi.useRealTimers());

describe("GlobalSearch", () => {
  it("has no button where no search is mounted", () => {
    render(
      <>
        <SearchButton />
        <SearchField />
      </>,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("opens with the field focused and the common actions ready", () => {
    openSearch();
    expect(input()).toHaveFocus();
    expect(options()).toEqual(["Transfer StokProduk & Stok"]);
    expect(screen.getByText("Contoh: kode produk.")).toBeInTheDocument();
  });

  it("goes to a page, hands over the target and remembers it", async () => {
    openSearch();
    type("pindah");
    await act(async () => fireEvent.click(screen.getByRole("option")));
    expect(navigate).toHaveBeenCalledWith({ to: "/stok/transfer" });
    expect(useSearchStore.getState().target).toEqual({ page: "/stok/transfer" });
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Cari apa saja" }));
    expect(
      within(screen.getByRole("group", { name: "Terakhir dibuka" })).getByText("Transfer Stok"),
    ).toBeInTheDocument();
  });

  it("clears the recent list", () => {
    useRecentStore.getState().add("u1", { title: "Lama", target: { page: "/stok/transfer" } });
    openSearch();
    fireEvent.click(screen.getByRole("button", { name: "Hapus" }));
    expect(screen.queryByText("Lama")).toBeNull();
  });

  it("runs a feature in place", () => {
    openSearch();
    type("mode gelap");
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(run).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("walks the results with the arrow keys", () => {
    results = { ...NOTHING, groups: [customers(2)] };
    openSearch();
    type("siti");
    const selected = () => screen.getByRole("option", { selected: true }).textContent;
    expect(selected()).toBe("Siti 1");
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    expect(selected()).toBe("Siti 2");
    fireEvent.keyDown(input(), { key: "ArrowDown" });
    expect(selected()).toBe("Siti 1");
    fireEvent.keyDown(input(), { key: "ArrowUp" });
    expect(selected()).toBe("Siti 2");
  });

  it("shows five of a kind until asked for the rest", () => {
    results = { ...NOTHING, groups: [customers(7)] };
    openSearch();
    type("siti");
    expect(options()).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "Tampilkan 2 lagi" }));
    expect(options()).toHaveLength(7);
  });

  it("waits for the data before Enter opens a record", async () => {
    results = { groups: [customers(1)], loading: true, failed: false };
    const view = openSearch();
    type("siti");
    expect(screen.getByText("Mencari data...")).toBeInTheDocument();
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(navigate).not.toHaveBeenCalled();
    results = { ...NOTHING, groups: [customers(1)] };
    await act(async () => view.rerender(screenWithSearch()));
    expect(navigate).toHaveBeenCalledWith({ to: "/penjualan/pelanggan" });
  });

  it("says plainly when nothing is found", () => {
    openSearch();
    type("zzqqxx");
    expect(screen.getByText("Tidak ketemu “zzqqxx”")).toBeInTheDocument();
  });

  it("offers another try when the data could not be read", () => {
    const retry = vi.fn();
    results = { groups: [], loading: false, failed: true, retry };
    openSearch();
    type("siti");
    expect(screen.queryByText(/Tidak ketemu/)).toBeNull();
    fireEvent.click(within(screen.getByRole("alert")).getByRole("button", { name: "coba lagi" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("says when the results are a guess, and shows a note", () => {
    results = { ...NOTHING, groups: [customers(1)], isGuess: true, note: "Tidak ada internet." };
    openSearch();
    type("sitti");
    expect(screen.getByText(/Mungkin maksudnya ini/)).toBeInTheDocument();
    expect(screen.getByText("Tidak ada internet.")).toBeInTheDocument();
  });

  it("closes with Escape and gives the focus back", () => {
    render(<GlobalSearch places={PLACES} useResults={() => results} examples="" />);
    render(<SearchField />);
    const field = screen.getByRole("button", { name: /Cari apa saja/ });
    field.focus();
    fireEvent.click(field);
    fireEvent.keyDown(input(), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(field).toHaveFocus();
  });
});
