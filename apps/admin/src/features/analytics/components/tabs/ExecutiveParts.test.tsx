import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../../test/helpers/screenWidth";
import type { PrioritizedQuickActions } from "../../schema";
import { Section } from "./ExecutiveParts";
import PriorityActions from "./PriorityActions";

afterEach(() => vi.unstubAllGlobals());

describe("Ringkasan on a wide screen", () => {
  it("shows what a phone folds away, and it can still be folded", () => {
    stubScreenWidth(1440);
    render(<Section title="Insight Bisnis">Isi insight</Section>);
    expect(screen.getByText("Isi insight")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Insight Bisnis/ }));
    expect(screen.queryByText("Isi insight")).not.toBeInTheDocument();
  });

  it("each priority keeps its own list and opens its target", () => {
    const onOpen = vi.fn();
    const to = { section: "inventory" };
    const actions = {
      tinggi: [{ label: "Tambah stok", detail: null, to }],
      sedang: [{ label: "Stok menipis", detail: null, to }],
      rendah: [],
    } as unknown as PrioritizedQuickActions;
    render(<PriorityActions actions={actions} onOpen={onOpen} />);
    const [high] = screen.getAllByRole("list");
    fireEvent.click(within(high!).getByRole("button", { name: /Tambah stok/ }));
    expect(onOpen).toHaveBeenCalledWith(to);
  });
});
