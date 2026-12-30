import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../pelanggan", () => ({
  searchPelanggan: vi.fn().mockResolvedValue([]),
  addPelanggan: vi.fn().mockResolvedValue({ id: "np1", nama: "BUDI" }),
  findPelangganByNama: vi.fn().mockResolvedValue([]),
}));

import { fieldPicks } from "@deera/shared/lib/fieldPicks";
import type { LocalSale } from "../../../lib/db";
import { addPelanggan, findPelangganByNama, searchPelanggan } from "../../pelanggan";
import BuyerInput from "./BuyerInput";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(searchPelanggan).mockResolvedValue([]);
});

describe("BuyerInput", () => {
  it("renders input with placeholder", () => {
    render(<BuyerInput value="" onChange={vi.fn()} onSelect={vi.fn()} disabled={false} />);
    expect(screen.getByPlaceholderText("Nama pembeli (opsional)")).toBeInTheDocument();
  });

  it("calls onChange with uppercase when user types", () => {
    const onChange = vi.fn();
    render(<BuyerInput value="" onChange={onChange} onSelect={vi.fn()} disabled={false} />);
    fireEvent.change(screen.getByPlaceholderText("Nama pembeli (opsional)"), {
      target: { value: "budi" },
    });
    expect(onChange).toHaveBeenCalledWith("BUDI");
  });

  it("shows suggestions when searchPelanggan returns results", async () => {
    vi.mocked(searchPelanggan).mockResolvedValue([{ id: "p1", nama: "BUDI", no_hp: "081" }]);
    render(<BuyerInput value="BU" onChange={vi.fn()} onSelect={vi.fn()} disabled={false} />);
    await waitFor(() => expect(screen.getByText("BUDI")).toBeInTheDocument());
  });

  it("shows HP when suggestion has no_hp", async () => {
    vi.mocked(searchPelanggan).mockResolvedValue([{ id: "p1", nama: "BUDI", no_hp: "08111" }]);
    render(<BuyerInput value="BU" onChange={vi.fn()} onSelect={vi.fn()} disabled={false} />);
    await waitFor(() => expect(screen.getByText("08111")).toBeInTheDocument());
  });

  it("calls onSelect and closes dropdown on suggestion click", async () => {
    const onSelect = vi.fn();
    vi.mocked(searchPelanggan).mockResolvedValue([{ id: "p1", nama: "BUDI", no_hp: "081" }]);
    render(<BuyerInput value="BU" onChange={vi.fn()} onSelect={onSelect} disabled={false} />);
    await waitFor(() => screen.getByText("BUDI"));
    fireEvent.click(screen.getByText("BUDI"));
    expect(onSelect).toHaveBeenCalledWith({ id: "p1", nama: "BUDI", no_hp: "081" });
  });

  it("shows add-new option when value doesn't exactly match suggestions", async () => {
    vi.mocked(searchPelanggan).mockResolvedValue([{ id: "p1", nama: "BUDIMAN", no_hp: "" }]);
    render(<BuyerInput value="BUDI" onChange={vi.fn()} onSelect={vi.fn()} disabled={false} />);
    await waitFor(() => expect(screen.getByText(/Simpan/)).toBeInTheDocument());
  });

  it("does NOT show add-new when exact match exists", async () => {
    vi.mocked(searchPelanggan).mockResolvedValue([{ id: "p1", nama: "BUDI", no_hp: "" }]);
    render(<BuyerInput value="BUDI" onChange={vi.fn()} onSelect={vi.fn()} disabled={false} />);
    await waitFor(() => screen.getByText("BUDI"));
    expect(screen.queryByText(/Simpan/)).not.toBeInTheDocument();
  });

  it("add-new button calls addPelanggan and onSelect", async () => {
    const onSelect = vi.fn();
    vi.mocked(searchPelanggan).mockResolvedValue([{ id: "p1", nama: "BUDIMAN", no_hp: "" }]);
    vi.mocked(addPelanggan).mockResolvedValue({ id: "np1", nama: "BUDI" });
    render(<BuyerInput value="BUDI" onChange={vi.fn()} onSelect={onSelect} disabled={false} />);
    await waitFor(() => screen.getByText(/Simpan/));
    fireEvent.click(screen.getByText(/Simpan/));
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith({ id: "np1", nama: "BUDI" }));
  });

  it("no suggestions shown when value is empty", async () => {
    render(<BuyerInput value="" onChange={vi.fn()} onSelect={vi.fn()} disabled={false} />);
    await waitFor(() => expect(searchPelanggan).not.toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: /BUDI/ })).not.toBeInTheDocument();
  });

  it("opens above the field unless told to open under it", async () => {
    vi.mocked(searchPelanggan).mockResolvedValue([{ id: "p1", nama: "BUDI", no_hp: "" }]);
    const menu = () => screen.getByText("BUDI").closest("div");
    const { rerender } = render(<BuyerInput value="BU" onChange={vi.fn()} onSelect={vi.fn()} />);
    await waitFor(() => expect(menu()).toHaveClass("bottom-full"));
    rerender(<BuyerInput value="BU" onChange={vi.fn()} onSelect={vi.fn()} menuBelow />);
    expect(menu()).toHaveClass("top-full");
  });

  describe("choices on the keyboard", () => {
    const input = () => screen.getByPlaceholderText("Nama pembeli (opsional)");
    const choices = () => fieldPicks(input()) ?? [];
    const choose = (label: string) =>
      choices()
        .find((c) => c.label === label)
        ?.onPick?.();
    const sale = (buyer_name: string, pelanggan_id: string | null = null) =>
      ({ buyer_name, pelanggan_id }) as LocalSale;
    const recentSales = [sale("Budi"), sale("SARI", "p7"), sale("sari")];

    it("offers the regular buyers while empty and links the customer they belong to", async () => {
      const sari = { id: "p7", nama: "SARI", no_hp: "0812" };
      vi.mocked(findPelangganByNama).mockImplementation(async (n) => (n === "SARI" ? [sari] : []));
      const fns = { onChange: vi.fn(), onSelect: vi.fn() };
      render(<BuyerInput value="" recentSales={recentSales} {...fns} />);
      expect(choices().map((c) => c.label)).toEqual(["SARI", "BUDI"]);
      choose("SARI");
      await waitFor(() => expect(fns.onSelect).toHaveBeenCalledWith(sari));
      choose("BUDI");
      await waitFor(() => expect(fns.onChange).toHaveBeenCalledWith("BUDI"));
      expect(addPelanggan).not.toHaveBeenCalled();
    });

    it("doesn't guess which customer it is when two share the name", async () => {
      vi.mocked(findPelangganByNama).mockResolvedValue([
        { id: "p1", nama: "YANTI" },
        { id: "p2", nama: "YANTI" },
      ]);
      const fns = { onChange: vi.fn(), onSelect: vi.fn() };
      render(<BuyerInput value="" recentSales={[sale("YANTI", "p1")]} {...fns} />);
      choose("YANTI");
      await waitFor(() => expect(fns.onChange).toHaveBeenCalledWith("YANTI"));
      expect(fns.onSelect).not.toHaveBeenCalled();
    });

    it("tells customers with the same name apart, and closes the list after a choice", async () => {
      const twins = [
        { id: "p1", nama: "BUDI", no_hp: "08121111" },
        { id: "p2", nama: "BUDI", no_hp: "08122222" },
      ];
      vi.mocked(searchPelanggan).mockResolvedValue(twins);
      const onSelect = vi.fn();
      const ui = (value: string) => (
        <BuyerInput value={value} onChange={vi.fn()} onSelect={onSelect} />
      );
      const { rerender } = render(ui("BU"));
      await waitFor(() => expect(choices().map((c) => c.note)).toEqual(["1111", "2222"]));
      act(() => choices()[1]?.onPick?.());
      expect(onSelect).toHaveBeenCalledWith(twins[1]);
      rerender(ui("BUDI"));
      await waitFor(() => expect(searchPelanggan).toHaveBeenCalledWith("BUDI"));
      expect(screen.queryByText("08122222")).not.toBeInTheDocument();
    });
  });

  it("is disabled when disabled=true", () => {
    render(<BuyerInput value="" onChange={vi.fn()} onSelect={vi.fn()} disabled={true} />);
    expect(screen.getByPlaceholderText("Nama pembeli (opsional)")).toBeDisabled();
  });
});
