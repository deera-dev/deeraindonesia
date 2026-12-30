import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createQueryWrapper } from "../../../../../../test/helpers/renderWithProviders";
import { TestRouter } from "../../../shared/testing/TestRouter";
import { NOW, product, sale, sources, stock, transfer } from "../testData";

const fetchPackSources = vi.fn();
vi.mock("../api", () => ({ fetchPackSources: () => fetchPackSources() }));

const createTransfer = vi.fn();
vi.mock("@deera/shared/features/transfers/hooks", () => ({
  useCreateTransfer: () => createTransfer,
}));

const products = [
  product("D-01-AAA", ["HITAM", "NAVY"]),
  product("D-02-BBB", ["HITAM", "NAVY"]),
  product("D-03-CCC", ["HITAM", "NAVY"], "2026-12-20T00:00:00Z"),
];
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: () => ({ products, loading: false }),
}));

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), push: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast,
  useToastStore: { getState: () => ({ push: toast.push }) },
}));
vi.mock("../../transfer/components/TransferPage", () => ({ default: () => null }));

const { default: NgorderPack } = await import("./NgorderPack");
const { useNgorderPackStore } = await import("../store");
const { useSearchStore } = await import("@deera/shared/features/search/store");

const DATA = sources({
  gudang: [
    ...stock("D-01-AAA", { HITAM: 20, NAVY: 21 }),
    ...stock("D-02-BBB", { HITAM: 10, NAVY: 2 }),
    ...stock("D-03-CCC", { HITAM: 9, NAVY: 9 }),
  ],
  everSold: { "D-01-AAA": {}, "D-02-BBB": {}, "D-03-CCC": {} },
  sales: [sale("D-03-CCC", 4, "2026-12-26")],
});

async function open(data = DATA) {
  fetchPackSources.mockResolvedValue(data);
  const Wrapper = createQueryWrapper();
  const view = render(
    <Wrapper>
      <TestRouter>
        <NgorderPack />
      </TestRouter>
    </Wrapper>,
  );
  await screen.findByRole("region", { name: "Slow move" });
  return view;
}

const row = (kode: string) => screen.getByRole("button", { name: new RegExp(`^Bawa ${kode}`) });
const search = () => screen.getByRole("textbox", { name: "Tambah barang pilihan" });
const send = () => screen.getByRole("button", { name: "Buat Transfer" });
const total = () => screen.getAllByRole("status").at(-1);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
  vi.clearAllMocks();
  fetchPackSources.mockReset();
  createTransfer.mockReset();
  act(() =>
    useNgorderPackStore.setState({ selected: null, size: { seri: 3, sample: 1 }, day: "" }),
  );
});
afterEach(() => vi.useRealTimers());

describe("NgorderPack", () => {
  it("puts the slow movers in by itself and says why and how much", async () => {
    await open();
    await waitFor(() => expect(row("D-01-AAA")).toHaveAttribute("aria-pressed", "true"));
    expect(within(row("D-01-AAA")).getByText("Nggak laku 3 bulan, sisa 41")).toBeInTheDocument();
    expect(within(row("D-01-AAA")).getByText("Midi: 3 seri + 1 sampel")).toBeInTheDocument();
    expect(total()).toHaveTextContent("2 kode dari Gudang");
    expect(total()).toHaveTextContent("13 pcs");
    expect(screen.queryByRole("button", { name: /D-03-CCC/ })).not.toBeInTheDocument();
  });

  it("names the color that cannot fill three series", async () => {
    await open();
    expect(within(row("D-02-BBB")).getByText("Navy cuma 2")).toBeInTheDocument();
    expect(await within(row("D-02-BBB")).findByText("Midi: 6 pcs")).toBeInTheDocument();
  });

  it("drops a suggestion and adds an own pick by code", async () => {
    await open();
    await userEvent.click(row("D-02-BBB"));
    expect(row("D-02-BBB")).toHaveAttribute("aria-pressed", "false");

    await userEvent.type(search(), "03");
    expect(within(row("D-03-CCC")).getByText("Baru 10 hari")).toBeInTheDocument();
    await userEvent.click(row("D-03-CCC"));
    expect(search()).toHaveValue("");

    const own = screen.getByRole("region", { name: "Barang pilihan" });
    expect(within(own).getByRole("button", { name: /^Bawa D-03-CCC, 7 pcs/ })).toBeInTheDocument();
    expect(total()).toHaveTextContent("14 pcs");
  });

  it("says when a code has no stock in Gudang", async () => {
    await open();
    await userEvent.type(search(), "D-99");
    expect(screen.getByText("Kode itu nggak ada stoknya di Gudang.")).toBeInTheDocument();
  });

  it("follows other amounts, but leaves codes changed by hand alone", async () => {
    await open();
    await userEvent.click(screen.getByRole("button", { name: "Ubah warna D-02-BBB" }));
    const sheet = await screen.findByRole("dialog", { name: "D-02-BBB" });
    await userEvent.click(within(sheet).getByRole("button", { name: "Tambah HITAM, Midi" }));
    await userEvent.click(within(sheet).getByRole("button", { name: "Selesai" }));
    expect(total()).toHaveTextContent("14 pcs");

    await userEvent.click(screen.getByRole("button", { name: "Kurangi Seri per ukuran" }));
    expect(within(row("D-01-AAA")).getByText("Midi: 2 seri + 1 sampel")).toBeInTheDocument();
    expect(total()).toHaveTextContent("12 pcs");
  });

  it("empties the list and fills it again on request", async () => {
    await open();
    await userEvent.click(await screen.findByRole("button", { name: "Kosongin" }));
    expect(send()).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Pilihin 5 teratas" }));
    expect(total()).toHaveTextContent("13 pcs");
  });

  it("does not fill in a second load while one is waiting for approval", async () => {
    const pending = [transfer([{ kode: "D-01-AAA", size: "Midi", warna: "HITAM", qty: 7 }])];
    await open({ ...DATA, pending });
    expect(screen.getByText(/Udah ada 7 pcs ke Ngorder yang nunggu/)).toBeInTheDocument();
    expect(send()).toBeDisabled();
    expect(row("D-01-AAA")).toHaveAttribute("aria-pressed", "false");
  });

  it("makes one waiting transfer from Gudang to Ngorder, also on a double tap", async () => {
    await open();
    await waitFor(() => expect(send()).toBeEnabled());
    let answer: (t: unknown) => void = () => {};
    createTransfer.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    fireEvent.click(send());
    fireEvent.click(send());
    await act(async () => answer(transfer([], { id: "new" })));

    expect(createTransfer).toHaveBeenCalledTimes(1);
    expect(createTransfer).toHaveBeenCalledWith({
      fromLocation: "gudang",
      toLocation: "ngorder",
      notes: "Bawaan ngorder",
      items: [
        { kode: "D-01-AAA", size: "Midi", warna: "HITAM", qty: 3 },
        { kode: "D-01-AAA", size: "Midi", warna: "NAVY", qty: 4 },
        { kode: "D-02-BBB", size: "Midi", warna: "HITAM", qty: 4 },
        { kode: "D-02-BBB", size: "Midi", warna: "NAVY", qty: 2 },
      ],
    });
    const [, message, options] = toast.push.mock.calls[0]!;
    expect(message).toBe("Transfer 13 pcs ke Ngorder dibuat, tinggal disetujui.");
    act(() => options.action.onClick());
    expect(useSearchStore.getState().target).toEqual({
      page: "/stok/transfer",
      tab: "pending",
      open: "new",
    });
    await waitFor(() => expect(send()).toBeDisabled());
  });

  it("does not send twice when the answer got lost on a bad connection", async () => {
    await open();
    await waitFor(() => expect(send()).toBeEnabled());
    createTransfer.mockRejectedValue(new Error("Failed to fetch"));
    fetchPackSources.mockRejectedValue(new Error("Failed to fetch"));
    await userEvent.click(send());
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(send()).toBeEnabled();

    const arrived = transfer(createTransfer.mock.calls[0]![0].items, { id: "new" });
    fetchPackSources.mockResolvedValue({ ...DATA, pending: [arrived] });
    await userEvent.click(send());
    await waitFor(() => expect(toast.push).toHaveBeenCalled());
    expect(createTransfer).toHaveBeenCalledTimes(1);
  });

  it("says so when the lost one did arrive but the picks changed since", async () => {
    await open();
    await waitFor(() => expect(send()).toBeEnabled());
    createTransfer.mockRejectedValue(new Error("Failed to fetch"));
    fetchPackSources.mockRejectedValue(new Error("Failed to fetch"));
    await userEvent.click(send());
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    const arrived = transfer(createTransfer.mock.calls[0]![0].items, { id: "new" });

    await userEvent.click(screen.getByRole("button", { name: /^Bawa D-02-BBB/ }));
    fetchPackSources.mockResolvedValue({ ...DATA, pending: [arrived] });
    await userEvent.click(send());
    await waitFor(() =>
      expect(toast.push).toHaveBeenCalledWith(
        "error",
        "Transfer yang tadi ternyata udah masuk. Cek dulu sebelum bikin yang baru.",
        expect.anything(),
      ),
    );
    expect(createTransfer).toHaveBeenCalledTimes(1);
    expect(useNgorderPackStore.getState().selected).not.toBeNull();
  });

  it("sends again when the first try never arrived", async () => {
    await open();
    await waitFor(() => expect(send()).toBeEnabled());
    createTransfer.mockRejectedValueOnce(new Error("Failed to fetch"));
    await userEvent.click(send());
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    createTransfer.mockResolvedValue(transfer([], { id: "new" }));
    await userEvent.click(send());
    await waitFor(() => expect(toast.push).toHaveBeenCalled());
    expect(createTransfer).toHaveBeenCalledTimes(2);
  });

  it("offers another try when the data cannot be read", async () => {
    fetchPackSources.mockRejectedValue(new Error("offline"));
    const Wrapper = createQueryWrapper();
    render(
      <Wrapper>
        <TestRouter>
          <NgorderPack />
        </TestRouter>
      </Wrapper>,
    );
    expect(await screen.findByText(/gagal dimuat/)).toBeInTheDocument();
    fetchPackSources.mockResolvedValue(DATA);
    await userEvent.click(screen.getByRole("button", { name: /coba lagi/i }));
    expect(await screen.findByRole("region", { name: "Slow move" })).toBeInTheDocument();
  });
});
