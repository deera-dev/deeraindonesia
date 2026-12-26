import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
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
});
