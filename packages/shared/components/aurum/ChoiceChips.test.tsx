import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ChoiceChips } from "./ChoiceChips";

describe("ChoiceChips", () => {
  it("shows every option, marks the selected ones and reports taps", async () => {
    const onToggle = vi.fn();
    render(
      <ChoiceChips
        label="Lokasi"
        options={[
          { value: "cideng", label: "Cideng" },
          { value: "tegalgubug", label: "Tegalgubug" },
          { value: "gudang", label: "Gudang", disabled: true },
        ]}
        value={["cideng"]}
        onToggle={onToggle}
      />,
    );
    expect(screen.getByRole("group", { name: "Lokasi" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cideng" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(screen.getByRole("button", { name: "Tegalgubug" }));
    expect(onToggle).toHaveBeenCalledWith("tegalgubug");
    expect(screen.getByRole("button", { name: "Gudang" })).toBeDisabled();
  });
});
