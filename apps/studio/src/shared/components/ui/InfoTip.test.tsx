import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { InfoTip } from "./InfoTip";

describe("InfoTip", () => {
  it("hides the explanation until the (i) button is pressed", () => {
    render(<InfoTip label="Tentang biaya">Angka pasti ada di fal.ai.</InfoTip>);
    expect(screen.queryByText("Angka pasti ada di fal.ai.")).not.toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Tentang biaya" });
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("note")).toHaveTextContent("Angka pasti ada di fal.ai.");
    fireEvent.click(button);
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });
});
