import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Figure } from "./Figure";
import { Fold } from "./Fold";

describe("Fold", () => {
  it("starts closed with a summary and opens on tap", async () => {
    render(
      <Fold title="Rincian" summary="3 warna">
        Isi rincian
      </Fold>,
    );
    const button = screen.getByRole("button", { name: /Rincian/ });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("3 warna")).toBeInTheDocument();
    expect(screen.queryByText("Isi rincian")).not.toBeInTheDocument();
    await userEvent.click(button);
    expect(screen.getByText("Isi rincian")).toBeInTheDocument();
  });
});

describe("Figure", () => {
  it("is a button only when it leads somewhere", async () => {
    const onOpen = vi.fn();
    const { rerender } = render(<Figure label="Omzet" value="Rp 1.200.000" note="naik 12%" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    rerender(<Figure label="Omzet" value="Rp 1.200.000" onOpen={onOpen} />);
    await userEvent.click(screen.getByRole("button", { name: /Omzet/ }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
});
