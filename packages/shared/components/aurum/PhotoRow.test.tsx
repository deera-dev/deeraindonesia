import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { GroupLabel, PhotoRow, RowMeta } from "./PhotoRow";

describe("PhotoRow", () => {
  it("opens from the row and keeps the action button separate", async () => {
    const onOpen = vi.fn();
    const onAction = vi.fn();
    render(
      <PhotoRow
        title="D-118-RTW"
        onOpen={onOpen}
        action={
          <button type="button" onClick={onAction}>
            Seri
          </button>
        }
      >
        <RowMeta>24 pcs</RowMeta>
      </PhotoRow>,
    );
    await userEvent.click(screen.getByRole("button", { name: /D-118-RTW/ }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "Seri" }));
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("is plain text without onOpen", () => {
    render(<PhotoRow title="D-118-RTW" />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("tells screen readers when a toggle row is selected", () => {
    render(<PhotoRow title="D-118-RTW" onOpen={vi.fn()} pressed selected />);
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });

  it("shows the badge, including zero, and hides the photo frame on request", () => {
    const { container, rerender } = render(<PhotoRow title="D-118" badge={0} />);
    expect(screen.getByText("0")).toBeInTheDocument();
    rerender(<PhotoRow title="Bu Siti" showPhoto={false} />);
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
  });
});

describe("GroupLabel", () => {
  it("is a heading with an aside", () => {
    render(<GroupLabel aside="3 kode">Hari ini</GroupLabel>);
    expect(screen.getByRole("heading", { name: "Hari ini" })).toBeInTheDocument();
    expect(screen.getByText("3 kode")).toBeInTheDocument();
  });
});
