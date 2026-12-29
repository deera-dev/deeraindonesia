import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ModalFooter, wantsNext } from "./ModalFooter";

describe("ModalFooter", () => {
  it("links Simpan to the form and calls onCancel from Batal", () => {
    const onCancel = vi.fn();
    render(<ModalFooter formId="potong-form" onCancel={onCancel} saving={false} />);
    expect(screen.getByText("Simpan").closest("button")).toHaveAttribute("form", "potong-form");
    expect(screen.getByText("Simpan").closest("button")).toHaveAttribute("type", "submit");
    fireEvent.click(screen.getByText("Batal"));
    expect(onCancel).toHaveBeenCalled();
  });

  it("uses a custom save label", () => {
    render(<ModalFooter formId="f" onCancel={vi.fn()} saving={false} saveLabel="Bayar" />);
    expect(screen.getByText("Bayar")).toBeInTheDocument();
  });

  it("shows a busy state and disables both buttons while saving", () => {
    render(<ModalFooter formId="f" onCancel={vi.fn()} saving />);
    const busy = screen.getByText("Menyimpan...").closest("button");
    expect(busy).toBeDisabled();
    expect(busy!.querySelector(".aurum-spinner")).not.toBeNull();
    expect(screen.getByText("Batal").closest("button")).toBeDisabled();
  });

  it("keeps the pay in view above the buttons", () => {
    render(<ModalFooter formId="f" onCancel={vi.fn()} saving={false} total={1240000} />);
    expect(screen.getByRole("status")).toHaveTextContent("Total upahRp 1.240.000");
  });

  it("swaps Batal for Simpan & Lanjut when withNext is set", () => {
    render(<ModalFooter formId="f" onCancel={vi.fn()} saving={false} withNext />);
    expect(screen.queryByText("Batal")).toBeNull();
    const next = screen.getByText("Simpan & Lanjut").closest("button");
    expect(next).toHaveAttribute("type", "submit");
    expect(next).toHaveAttribute("form", "f");
    expect(next).toHaveAttribute("data-next", "1");
  });

  it("tells which submit button was pressed", () => {
    const seen: boolean[] = [];
    render(
      <>
        <form
          id="f"
          onSubmit={(e) => {
            e.preventDefault();
            seen.push(wantsNext(e));
          }}
        />
        <ModalFooter formId="f" onCancel={vi.fn()} saving={false} withNext />
      </>,
    );
    fireEvent.click(screen.getByText("Simpan & Lanjut"));
    fireEvent.click(screen.getByText("Simpan"));
    expect(seen).toEqual([true, false]);
  });
});
