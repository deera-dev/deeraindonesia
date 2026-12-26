import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./BlastCreateForm", () => ({
  default: ({ onCreated }) => (
    <button type="button" onClick={() => onCreated({ id: "baru" })}>
      Form
    </button>
  ),
}));
vi.mock("./BlastHistoryList", () => ({
  default: ({ autoOpenId }) => <div>Riwayat {autoOpenId ?? "-"}</div>,
}));

const { default: BlastPanel } = await import("./BlastPanel");

describe("BlastPanel", () => {
  it("tab Aurum Buat Baru dan Riwayat, setelah dibuat langsung ke Riwayat", () => {
    render(<BlastPanel />);
    expect(screen.getByRole("tab", { name: "Buat Baru" })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("button", { name: "Form" }));
    expect(screen.getByText("Riwayat baru")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Riwayat" })).toHaveAttribute("aria-selected", "true");
  });
});
