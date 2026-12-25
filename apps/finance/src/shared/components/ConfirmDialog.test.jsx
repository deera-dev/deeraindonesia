import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useConfirmStore } from "../confirm/store";
import ConfirmDialog from "./ConfirmDialog";

function ask(options) {
  let promise;
  act(() => {
    promise = useConfirmStore.getState().ask(options);
  });
  return promise;
}

beforeEach(() => {
  useConfirmStore.setState({ request: null });
});

describe("ConfirmDialog", () => {
  it("renders nothing without a request", () => {
    const { container } = render(<ConfirmDialog />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows title, message and labels", () => {
    render(<ConfirmDialog />);
    ask({
      title: "Hapus kasbon ini?",
      message: "Tidak bisa dikembalikan.",
      confirmLabel: "Ya, Hapus",
    });
    expect(screen.getByRole("dialog")).toHaveAccessibleName("Hapus kasbon ini?");
    expect(screen.getByText("Tidak bisa dikembalikan.")).toBeInTheDocument();
    expect(screen.getByText("Ya, Hapus")).toBeInTheDocument();
    expect(screen.getByText("Batal")).toHaveFocus();
  });

  it("confirm button resolves true and closes", async () => {
    render(<ConfirmDialog />);
    const promise = ask({ title: "Hapus?" });
    fireEvent.click(screen.getByText("Ya, Lanjutkan"));
    await expect(promise).resolves.toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("Batal resolves false", async () => {
    render(<ConfirmDialog />);
    const promise = ask({ title: "Hapus?" });
    fireEvent.click(screen.getByText("Batal"));
    await expect(promise).resolves.toBe(false);
  });

  it("Escape resolves false", async () => {
    render(<ConfirmDialog />);
    const promise = ask({ title: "Hapus?" });
    fireEvent.keyDown(document, { key: "Escape" });
    await expect(promise).resolves.toBe(false);
  });

  it("danger uses red confirm button", () => {
    render(<ConfirmDialog />);
    ask({ title: "Hapus?", confirmLabel: "Ya, Hapus", danger: true });
    expect(screen.getByText("Ya, Hapus").closest("button")).toHaveClass("aurum-btn--danger");
  });
});
