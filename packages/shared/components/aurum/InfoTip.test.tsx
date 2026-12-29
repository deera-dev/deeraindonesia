import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { InfoTip } from "./InfoTip";

describe("InfoTip", () => {
  it("penjelasan tersembunyi sampai ikon diketuk", () => {
    render(<InfoTip text="Stok = Produksi − Terjual." />);
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Penjelasan" }));
    expect(screen.getByRole("tooltip")).toHaveTextContent("Stok = Produksi − Terjual.");
  });

  it("Escape dan ketuk di luar menutup penjelasan", () => {
    render(<InfoTip text="Isi" label="Apa ini?" />);
    const btn = screen.getByRole("button", { name: "Apa ini?" });
    fireEvent.click(btn);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).toBeNull();
    fireEvent.click(btn);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("moves the bubble back inside the screen near an edge", () => {
    const rect = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue({ left: 208, right: 464 } as DOMRect);
    const width = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(360);
    render(<InfoTip text="Tepi kanan" />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("tooltip").style.marginLeft).toBe("-116px");
    rect.mockRestore();
    width.mockRestore();
  });
});
