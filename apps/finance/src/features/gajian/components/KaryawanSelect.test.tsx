import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../karyawan", () => ({
  timLabel: vi.fn((t) => `Tim ${t}`),
}));
vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  inputCls: "",
}));

import KaryawanSelect from "./KaryawanSelect";

const list = [
  { id: "k1", nama: "BUDI", tim: "jahit" },
  { id: "k2", nama: "ANI", tim: "potong" },
  { id: "k3", nama: "SARI", tim: "jahit" },
];

describe("KaryawanSelect", () => {
  it("shows the team as one-tap chips", () => {
    render(<KaryawanSelect value="k3" onChange={vi.fn()} list={list as never} timFilter="jahit" />);
    expect(screen.getByRole("button", { name: "BUDI" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "SARI" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("ANI")).toBeNull();
    expect(document.querySelector("select")).toBeNull();
  });

  it("picks a person with one tap", () => {
    const onChange = vi.fn();
    render(<KaryawanSelect value="" onChange={onChange} list={list as never} timFilter="jahit" />);
    fireEvent.click(screen.getByRole("button", { name: "BUDI" }));
    expect(onChange).toHaveBeenCalledWith("k1");
  });

  it("shows every name of a big team, none hidden", () => {
    const big = Array.from({ length: 13 }, (_, i) => ({
      id: `b${i}`,
      nama: `ORANG ${i}`,
      tim: "jahit",
    }));
    render(<KaryawanSelect value="" onChange={vi.fn()} list={big as never} timFilter="jahit" />);
    expect(screen.getAllByRole("button")).toHaveLength(13);
    expect(document.querySelector("select")).toBeNull();
  });

  it("falls back to all list when no karyawan in timFilter", () => {
    render(<KaryawanSelect value="" onChange={vi.fn()} list={list as never} timFilter="qc" />);
    expect(screen.getByText(/BUDI/)).toBeInTheDocument();
    expect(screen.getByText(/ANI/)).toBeInTheDocument();
    expect(screen.getByText(/SARI/)).toBeInTheDocument();
  });

  it("shows timLabel for karyawan not in timFilter (fallback mode)", () => {
    render(<KaryawanSelect value="" onChange={vi.fn()} list={list as never} timFilter="qc" />);
    expect(screen.getAllByText(/Tim jahit/).length).toBeGreaterThan(0);
  });

  it("picks someone from another team when the team is empty", () => {
    const onChange = vi.fn();
    render(<KaryawanSelect value="" onChange={onChange} list={list as never} timFilter="qc" />);
    fireEvent.click(screen.getByRole("button", { name: "BUDI (Tim jahit)" }));
    expect(onChange).toHaveBeenCalledWith("k1");
  });
});
