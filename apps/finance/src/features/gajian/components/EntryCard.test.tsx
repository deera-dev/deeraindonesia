import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  fmtRp: vi.fn((v) => `Rp${v}`),
}));

import EntryCard from "./EntryCard";

describe("EntryCard", () => {
  it("renders nama", () => {
    render(<EntryCard nama="BUDI" amount={100000} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText("BUDI")).toBeInTheDocument();
  });

  it("renders sub when provided", () => {
    render(<EntryCard nama="A" sub="10 pcs" amount={0} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText("10 pcs")).toBeInTheDocument();
  });

  it("does not render sub when not provided", () => {
    render(<EntryCard nama="A" amount={0} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Ubah A" })).toHaveTextContent("AUbahRp0");
  });

  it("renders amount via fmtRp", () => {
    render(<EntryCard nama="A" amount={500000} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText("Rp500000")).toBeInTheDocument();
  });

  it("the whole row opens the entry, with a visible Ubah", () => {
    const onEdit = vi.fn();
    render(<EntryCard nama="A" amount={0} onEdit={onEdit} onDelete={vi.fn()} />);
    fireEvent.click(screen.getByText("Ubah"));
    expect(onEdit).toHaveBeenCalled();
  });

  it("calls onDelete from Hapus in the row menu", () => {
    const onDelete = vi.fn();
    render(<EntryCard nama="A" amount={0} onEdit={vi.fn()} onDelete={onDelete} />);
    expect(screen.queryByText("Hapus")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Menu A" }));
    fireEvent.click(screen.getByText("Hapus"));
    expect(onDelete).toHaveBeenCalled();
  });
});
