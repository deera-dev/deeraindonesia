import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PhotoGrid, PhotoTile } from "./PhotoTile";

describe("PhotoTile", () => {
  it("opens on tap and keeps the corner control separate", async () => {
    const onOpen = vi.fn();
    const onStar = vi.fn();
    render(
      <PhotoGrid>
        <PhotoTile
          title="D-118"
          meta="24 pcs"
          count={3}
          onOpen={onOpen}
          corner={
            <button type="button" onClick={onStar}>
              Favorit
            </button>
          }
        />
      </PhotoGrid>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Favorit" }));
    expect(onOpen).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: /D-118/ }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("reports the selected state", () => {
    render(<PhotoTile title="D-118" onOpen={vi.fn()} pressed selected />);
    expect(screen.getByRole("button")).toHaveAttribute("aria-pressed", "true");
  });
});
