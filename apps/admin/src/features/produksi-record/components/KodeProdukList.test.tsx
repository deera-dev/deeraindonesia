import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import KodeProdukList from "./KodeProdukList";

const baseEntry = {
  _key: "k1",
  kodeAngka: "07",
  kodeBahan: "OSK",
  upahJahit: "",
  template: null,
  loadingTpl: false,
};

function makeHandlers() {
  return {
    onKodeAngkaChange: vi.fn(),
    onUpahJahitChange: vi.fn(),
    onRemove: vi.fn(),
  };
}

describe("KodeProdukList", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renders kode angka input and kodeBahan as read-only text", () => {
    const h = makeHandlers();
    render(<KodeProdukList entries={[baseEntry as never]} canRemove={false} {...h} />);
    expect(screen.getByDisplayValue("07")).toBeInTheDocument();
    expect(screen.getAllByText("OSK").length).toBeGreaterThan(0);
    expect(screen.queryByDisplayValue("OSK")).not.toBeInTheDocument();
  });

  it("calls onKodeAngkaChange(idx, value) when kodeAngka typed", async () => {
    const h = makeHandlers();
    const user = userEvent.setup();
    render(
      <KodeProdukList
        entries={[{ ...baseEntry, kodeAngka: "" } as never]}
        canRemove={false}
        {...h}
      />,
    );
    await user.type(screen.getByPlaceholderText("07"), "9");
    expect(h.onKodeAngkaChange).toHaveBeenCalledWith(0, expect.any(String));
  });

  it("does not render an editable kodeBahan input (kode bahan is set once at batch level)", () => {
    const h = makeHandlers();
    render(<KodeProdukList entries={[baseEntry as never]} canRemove={false} {...h} />);
    expect(screen.queryByPlaceholderText("OSK")).not.toBeInTheDocument();
  });

  it("shows a hint when kodeBahan is still empty", () => {
    const h = makeHandlers();
    render(
      <KodeProdukList
        entries={[{ ...baseEntry, kodeBahan: "" } as never]}
        canRemove={false}
        {...h}
      />,
    );
    expect(screen.getByText(/Isi.*Kode Bahan.*di atas dulu/)).toBeInTheDocument();
  });

  it("shows × remove button when canRemove=true and calls onRemove(idx)", async () => {
    const h = makeHandlers();
    const user = userEvent.setup();
    render(<KodeProdukList entries={[baseEntry as never]} canRemove={true} {...h} />);
    await user.click(screen.getByText("×"));
    expect(h.onRemove).toHaveBeenCalledWith(0);
  });

  it("does not show × remove button when canRemove=false", () => {
    const h = makeHandlers();
    render(<KodeProdukList entries={[baseEntry as never]} canRemove={false} {...h} />);
    expect(screen.queryByText("×")).not.toBeInTheDocument();
  });

  it("shows Mengecek HPP... when loadingTpl=true", () => {
    const h = makeHandlers();
    render(
      <KodeProdukList
        entries={[{ ...baseEntry, loadingTpl: true } as never]}
        canRemove={false}
        {...h}
      />,
    );
    expect(screen.getByText(/Mengecek HPP/)).toBeInTheDocument();
  });

  it("shows HPP info when template set", () => {
    const h = makeHandlers();
    const tpl = { total_hpp: 85000, bahan_items: [] };
    render(
      <KodeProdukList
        entries={[{ ...baseEntry, template: tpl } as never]}
        canRemove={false}
        {...h}
      />,
    );
    expect(screen.getByText(/HPP.*85\.000|85\.000.*HPP/)).toBeInTheDocument();
  });

  it("shows 'Belum ada Template HPP' when template=false", () => {
    const h = makeHandlers();
    render(
      <KodeProdukList
        entries={[{ ...baseEntry, template: false } as never]}
        canRemove={false}
        {...h}
      />,
    );
    expect(screen.getByText(/Belum ada Template HPP/)).toBeInTheDocument();
  });

  it("renders an Upah Jahit input and calls onUpahJahitChange(idx, value)", () => {
    const onUpahJahitChange = vi.fn();
    render(
      <KodeProdukList
        entries={[{ ...baseEntry, upahJahit: "25000" } as never]}
        canRemove={false}
        onKodeAngkaChange={vi.fn()}
        onRemove={vi.fn()}
        onUpahJahitChange={onUpahJahitChange}
      />,
    );
    const input = screen.getByLabelText("Upah jahit produk");
    expect(input).toHaveValue("25.000");
    fireEvent.change(input, { target: { value: "30000" } });
    expect(onUpahJahitChange).toHaveBeenCalledWith(0, "30000");
  });

  it("does not render Upah Jahit input when onUpahJahitChange is not provided", () => {
    render(
      <KodeProdukList
        entries={[baseEntry as never]}
        canRemove={false}
        onKodeAngkaChange={vi.fn()}
        onRemove={vi.fn()}
      />,
    );
    expect(screen.queryByLabelText("Upah jahit produk")).toBeNull();
  });

  it("renders one row per entry, each with its own index-scoped handlers", async () => {
    const h = makeHandlers();
    const user = userEvent.setup();
    const entries = [
      { ...baseEntry, _key: "k1", kodeAngka: "07" },
      { ...baseEntry, _key: "k2", kodeAngka: "08" },
    ];
    render(<KodeProdukList entries={entries as never} canRemove={true} {...h} />);
    const removeButtons = screen.getAllByText("×");
    expect(removeButtons.length).toBe(2);
    await user.click(removeButtons[1]);
    expect(h.onRemove).toHaveBeenCalledWith(1);
  });
});
