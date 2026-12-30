import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import PriceEditor from "./PriceEditor";

describe("PriceEditor", () => {
  it("renders with initial harga value", () => {
    render(<PriceEditor harga={100000} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByRole("textbox")).toHaveValue("100.000");
  });

  it("calls onSave with parsed int on save button click", () => {
    const onSave = vi.fn();
    render(<PriceEditor harga={100000} onSave={onSave} onCancel={vi.fn()} />);
    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "80000" } });
    fireEvent.click(screen.getByLabelText("Simpan harga"));
    expect(onSave).toHaveBeenCalledWith(80000);
  });

  it("calls onSave on Enter key", () => {
    const onSave = vi.fn();
    render(<PriceEditor harga={100000} onSave={onSave} onCancel={vi.fn()} />);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Enter" });
    expect(onSave).toHaveBeenCalledWith(100000);
  });

  it("calls onCancel on Escape key", () => {
    const onCancel = vi.fn();
    render(<PriceEditor harga={100000} onSave={vi.fn()} onCancel={onCancel} />);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });
    expect(onCancel).toHaveBeenCalled();
  });

  it("calls onCancel on cancel button click", () => {
    const onCancel = vi.fn();
    render(<PriceEditor harga={100000} onSave={vi.fn()} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(onCancel).toHaveBeenCalled();
  });

  it("falls back to original harga if input is empty/zero", () => {
    const onSave = vi.fn();
    render(<PriceEditor harga={100000} onSave={onSave} onCancel={vi.fn()} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "" } });
    fireEvent.click(screen.getByLabelText("Simpan harga"));
    expect(onSave).toHaveBeenCalledWith(100000);
  });

  it("strips non-digits from input", () => {
    const onSave = vi.fn();
    render(<PriceEditor harga={100000} onSave={onSave} onCancel={vi.fn()} />);
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Rp 80.000" } });
    fireEvent.click(screen.getByLabelText("Simpan harga"));
    expect(onSave).toHaveBeenCalledWith(80000);
  });

  it("fills a quick price on the phone's pad without saving it", () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const onSave = vi.fn();
    const quick = [{ label: "Terakhir 95.000", value: 95000 }];
    render(<PriceEditor harga={100000} quick={quick} onSave={onSave} onCancel={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Terakhir 95.000" }));
    expect(screen.getByRole("textbox")).toHaveValue("95.000");
    expect(onSave).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Selesai" }));
    expect(onSave).toHaveBeenCalledWith(95000);
    vi.unstubAllGlobals();
  });
});
