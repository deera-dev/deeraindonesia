import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import DiskonInput from "./DiskonInput";

function setup(diskonMode: "rp" | "persen" = "rp", diskonInput = "") {
  const fns = { onInputChange: vi.fn(), onModeChange: vi.fn(), onRemove: vi.fn() };
  render(
    <DiskonInput diskonMode={diskonMode} diskonInput={diskonInput} total={1287500} {...fns} />,
  );
  return fns;
}

describe("DiskonInput", () => {
  it("shows rupiah with separators and gives back plain digits", () => {
    const { onInputChange } = setup("rp", "25000");
    const field = screen.getByRole("textbox", { name: "Jumlah diskon" });
    expect(field).toHaveValue("25.000");
    fireEvent.change(field, { target: { value: "30.000" } });
    expect(onInputChange).toHaveBeenCalledWith("30000");
  });

  it("switches between rupiah and percent", () => {
    const { onModeChange } = setup();
    expect(screen.getByRole("button", { name: "Diskon rupiah" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Diskon persen" }));
    expect(onModeChange).toHaveBeenCalledWith("persen");
  });

  it("removes the discount", () => {
    const { onRemove } = setup("persen", "10");
    expect(screen.getByRole("textbox", { name: "Persentase diskon" })).toHaveValue("10");
    fireEvent.click(screen.getByRole("button", { name: "Hapus diskon" }));
    expect(onRemove).toHaveBeenCalled();
  });
});
