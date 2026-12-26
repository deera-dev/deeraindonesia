import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import InfoTip from "./InfoTip";

describe("InfoTip", () => {
  it("shows the short line and hides the long one until (i) is tapped", () => {
    render(<InfoTip title="Ringkas">Penjelasan panjang</InfoTip>);
    expect(screen.getByText("Ringkas")).toBeInTheDocument();
    expect(screen.queryByText("Penjelasan panjang")).toBeNull();
    const btn = screen.getByRole("button", { name: "Penjelasan" });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(btn);
    expect(screen.getByText("Penjelasan panjang")).toBeInTheDocument();
    expect(btn).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(btn);
    expect(screen.queryByText("Penjelasan panjang")).toBeNull();
  });
});
