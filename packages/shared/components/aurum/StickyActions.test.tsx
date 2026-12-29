import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { StickyActions } from "./StickyActions";

describe("StickyActions", () => {
  it("render tombol di dalam bar yang menempel di bawah", () => {
    const { container } = render(
      <StickyActions>
        <button type="button">Simpan</button>
      </StickyActions>,
    );
    expect(screen.getByRole("button", { name: "Simpan" })).toBeInTheDocument();
    expect(container.firstChild).toHaveClass("sticky");
  });

  it("shows the summary and total, and opens from the summary", async () => {
    const onSummary = vi.fn();
    render(
      <StickyActions summary="10 kode, 50 pcs" total="Rp 5.000.000" onSummary={onSummary}>
        <button type="button">Bayar</button>
      </StickyActions>,
    );
    await userEvent.click(screen.getByRole("button", { name: /10 kode, 50 pcs/ }));
    expect(onSummary).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Bayar" })).toBeInTheDocument();
  });

  it("announces the summary when it is not a button", () => {
    render(
      <StickyActions summary="Belum ada yang dipilih">
        <button type="button">Kirim</button>
      </StickyActions>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Belum ada yang dipilih");
  });

  it("fills the strip behind the dock in the bar's own color", () => {
    const { container, rerender } = render(<StickyActions summary="2 orang">x</StickyActions>);
    expect(container.firstChild).toHaveClass("aurum-bar", "aurum-bar--surface");
    rerender(<StickyActions>x</StickyActions>);
    expect(container.firstChild).toHaveClass("aurum-bar", "bg-aurum-bg");
    expect(container.firstChild).not.toHaveClass("aurum-bar--surface");
  });
});
