import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Tabs } from "./Tabs";

const TABS = [
  { value: "menunggu", label: "Menunggu", count: 3 },
  { value: "disetujui", label: "Disetujui" },
  { value: "ditolak", label: "Ditolak", count: 0 },
] as const;

describe("Tabs", () => {
  it("tandai tab aktif dan tampilkan jumlah > 0", () => {
    render(<Tabs label="Status" tabs={[...TABS]} value="menunggu" onChange={() => {}} />);
    expect(screen.getByRole("tab", { name: /Menunggu/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Disetujui" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.queryByText("0")).toBeNull();
  });

  it("klik tab memanggil onChange", () => {
    const onChange = vi.fn();
    render(<Tabs label="Status" tabs={[...TABS]} value="menunggu" onChange={onChange} />);
    fireEvent.click(screen.getByRole("tab", { name: "Ditolak" }));
    expect(onChange).toHaveBeenCalledWith("ditolak");
  });

  it("panah kanan/kiri pindah tab, berputar", () => {
    const onChange = vi.fn();
    render(<Tabs label="Status" tabs={[...TABS]} value="menunggu" onChange={onChange} />);
    const list = screen.getByRole("tablist");
    fireEvent.keyDown(list, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("disetujui");
    fireEvent.keyDown(list, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith("ditolak");
  });
});
