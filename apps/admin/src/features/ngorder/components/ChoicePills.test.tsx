import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ChoicePills, { KESAN_OPTIONS } from "./ChoicePills";

describe("ChoicePills", () => {
  it("menandai pilihan aktif dan mengirim pilihan baru", () => {
    const onChange = vi.fn();
    render(<ChoicePills label="Kesan" options={KESAN_OPTIONS} value="" onChange={onChange} />);
    expect(screen.getByRole("group", { name: "Kesan" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Belum tahu" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Tertarik" }));
    expect(onChange).toHaveBeenCalledWith("tertarik");
  });
});
