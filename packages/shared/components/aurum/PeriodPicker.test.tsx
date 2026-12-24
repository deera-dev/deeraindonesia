import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PeriodPicker, periodRange } from "./PeriodPicker";

const TODAY = new Date(2026, 11, 24);

describe("periodRange", () => {
  it("hari ini", () => {
    expect(periodRange("hari-ini", TODAY)).toEqual({
      preset: "hari-ini",
      from: "2026-12-24",
      to: "2026-12-24",
    });
  });

  it("7 hari termasuk hari ini", () => {
    expect(periodRange("7-hari", TODAY)).toMatchObject({ from: "2026-12-18", to: "2026-12-24" });
  });

  it("bulan ini mulai tanggal 1", () => {
    expect(periodRange("bulan-ini", TODAY)).toMatchObject({ from: "2026-12-01", to: "2026-12-24" });
  });

  it("7 hari melewati awal bulan", () => {
    expect(periodRange("7-hari", new Date(2026, 2, 3))).toMatchObject({ from: "2026-02-25" });
  });
});

describe("PeriodPicker", () => {
  const value = periodRange("hari-ini", TODAY);

  it("tandai pilihan aktif", () => {
    render(<PeriodPicker value={value} onChange={() => {}} />);
    expect(screen.getByRole("button", { name: "Hari ini" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.queryByLabelText("Dari")).toBeNull();
  });

  it("klik preset memanggil onChange dengan rentang baru", () => {
    const onChange = vi.fn();
    render(<PeriodPicker value={value} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Bulan ini" }));
    expect(onChange.mock.calls[0]?.[0]).toMatchObject({ preset: "bulan-ini" });
  });

  it("Pilih tanggal menampilkan input dari/sampai", () => {
    const onChange = vi.fn();
    render(<PeriodPicker value={{ ...value, preset: "pilih" }} onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Dari"), { target: { value: "2026-12-01" } });
    expect(onChange).toHaveBeenCalledWith({ ...value, preset: "pilih", from: "2026-12-01" });
  });
});
