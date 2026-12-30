import { useSearchStore } from "@deera/shared/features/search/store";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { TestRouter } from "../../../shared/testing/TestRouter";

const h = vi.hoisted(() => ({ insert: (_: { new: object }) => {} }));
vi.mock("@deera/shared/features/auth/hooks", () => ({
  useAuth: () => ({ user: { email: "admin@deera.id" } }),
}));
vi.mock("@deera/shared/lib/supabase", () => {
  const channel = {
    on: (_type: string, _filter: object, onInsert: typeof h.insert) => {
      h.insert = onInsert;
      return channel;
    },
    subscribe: () => channel,
  };
  return { supabase: { channel: () => channel, removeChannel: vi.fn() } };
});

import TransferNotice from "./TransferNotice";

it("opens the transfers that wait", async () => {
  render(<TransferNotice />, { wrapper: TestRouter });
  act(() =>
    h.insert({
      new: {
        status: "pending",
        created_by: "kasir@deera.id",
        created_by_name: "KASIR",
        from_location: "gudang",
        to_location: "cideng",
        items: [{ qty: 5 }],
      },
    }),
  );
  await userEvent.click(screen.getByRole("link", { name: "Lihat Transfer" }));
  expect(useSearchStore.getState().target).toEqual({ page: "/stok/transfer", tab: "pending" });
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});
