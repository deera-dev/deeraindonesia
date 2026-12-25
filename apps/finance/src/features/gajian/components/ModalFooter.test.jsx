import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { ModalFooter } from "./ModalFooter";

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
    expect(busy.querySelector(".aurum-spinner")).not.toBeNull();
    expect(screen.getByText("Batal").closest("button")).toBeDisabled();
  });
});
