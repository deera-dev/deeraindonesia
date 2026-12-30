import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";

const mutation = () => ({ mutateAsync: vi.fn(), isPending: false });
vi.mock("../hooks", () => ({
  useCalonCustomerListQuery: () => ({
    isLoading: false,
    data: [
      { id: "a", nama: "Toko Mawar", no_hp: "0811", catatan: "minat gamis" },
      { id: "b", nama: "Bu Siti", no_hp: "", catatan: "" },
    ],
  }),
  useDeleteCalonCustomerMutation: mutation,
  useCreateCalonCustomerMutation: mutation,
  useUpdateCalonCustomerMutation: mutation,
}));

const { default: CalonCustomerList } = await import("./CalonCustomerList");

afterEach(() => vi.unstubAllGlobals());

describe("CalonCustomerList on a wide screen", () => {
  it("shows a table, keeps the search anchor and opens the form from a row", () => {
    stubScreenWidth(1440);
    render(<CalonCustomerList />);
    const row = screen.getByRole("row", { name: /Toko Mawar/ });
    expect(row).toHaveTextContent("minat gamis");
    expect(row).toHaveAttribute("data-record", "a");
    expect(screen.getByRole("row", { name: /Bu Siti/ })).toHaveTextContent("Belum ada no HP");
    fireEvent.click(within(row).getByRole("button", { name: "Ubah Toko Mawar" }));
    expect(
      within(screen.getByRole("dialog", { name: "Ubah Calon Pelanggan" })).getByLabelText("Nama"),
    ).toHaveValue("Toko Mawar");
  });
});
