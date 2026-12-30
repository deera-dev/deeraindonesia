import { useSearchStore } from "@deera/shared/features/search/store";
import { RouterContextProvider } from "@tanstack/react-router";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestRouter } from "../testing/TestRouter";

const h = vi.hoisted(() => ({
  insert: (_: { new: object }) => {},
  channel: vi.fn(),
  removeChannel: vi.fn(),
}));
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "admin@deera.id" } }),
}));
vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { channel: h.channel, removeChannel: h.removeChannel },
}));

import TransferNotice from "./TransferNotice";

const transfer = {
  status: "pending",
  created_by: "kasir@deera.id",
  created_by_name: "KASIR",
  from_location: "gudang",
  to_location: "cideng",
  items: [{ qty: 2 }, { qty: 3 }],
};
const arrive = (over = {}) => act(() => h.insert({ new: { ...transfer, ...over } }));
const notice = () => screen.queryByRole("status");

beforeEach(() => {
  vi.clearAllMocks();
  h.channel.mockImplementation(() => {
    const channel = {
      on: vi.fn((_type: string, _filter: object, onInsert: typeof h.insert) => {
        h.insert = onInsert;
        return channel;
      }),
      subscribe: () => channel,
    };
    return channel;
  });
});

function open(path: string) {
  const router = createTestRouter([path]);
  const view = render(
    <RouterContextProvider router={router as never}>
      <TransferNotice />
    </RouterContextProvider>,
  );
  const goTo = (to: string) => act(() => router.navigate({ to }));
  return { ...view, goTo };
}

describe("TransferNotice", () => {
  it.each(["/", "/stok/produk"])("shows a new transfer on %s", (path) => {
    open(path);
    arrive();
    expect(notice()).toHaveTextContent("Transfer baru");
    expect(notice()).toHaveTextContent("KASIR");
    expect(notice()).toHaveTextContent("Gudang ke Cideng, 5 pcs");
  });

  it("stays the same one notice when moving between the two pages", async () => {
    const { goTo } = open("/");
    arrive();
    await goTo("/stok/produk");
    expect(screen.getAllByText("Transfer baru")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    await goTo("/");
    expect(notice()).not.toBeInTheDocument();
    expect(h.channel).toHaveBeenCalledTimes(1);
  });

  it("listens on no other page", async () => {
    const { goTo } = open("/");
    await goTo("/stok/hitung");
    expect(h.removeChannel).toHaveBeenCalledTimes(1);
    expect(h.channel).toHaveBeenCalledTimes(1);
  });

  it("says nothing about the user's own transfer or one that does not wait", () => {
    open("/");
    arrive({ created_by: "admin@deera.id" });
    arrive({ status: "approved" });
    expect(notice()).not.toBeInTheDocument();
  });

  it("opens the transfers that wait", () => {
    open("/");
    arrive();
    fireEvent.click(screen.getByRole("link", { name: "Lihat Transfer" }));
    expect(useSearchStore.getState().target).toEqual({ page: "/stok/transfer", tab: "pending" });
    expect(notice()).not.toBeInTheDocument();
  });

  it("goes away by itself after 12 seconds", () => {
    vi.useFakeTimers();
    open("/");
    arrive();
    act(() => void vi.advanceTimersByTime(12000));
    expect(notice()).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});
