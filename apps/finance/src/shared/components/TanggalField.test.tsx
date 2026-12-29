import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { localDateStr } from "../lib/format";
import TanggalField from "./TanggalField";

describe("TanggalField", () => {
  it("says today and only shows the date input after Ganti", () => {
    const onChange = vi.fn();
    render(<TanggalField label="Tanggal" value={localDateStr()} onChange={onChange} />);
    expect(screen.getByText("Tanggal: hari ini")).toBeInTheDocument();
    expect(screen.queryByLabelText("Tanggal")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Ganti tanggal" }));
    fireEvent.change(screen.getByLabelText("Tanggal"), { target: { value: "2026-07-01" } });
    expect(onChange).toHaveBeenCalledWith("2026-07-01");
  });

  it("asks for the date right away when there is none", () => {
    render(<TanggalField label="Tanggal" value="" onChange={vi.fn()} />);
    expect(screen.getByLabelText("Tanggal")).toBeRequired();
  });
});
