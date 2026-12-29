import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SectionChips, SectionTabs } from "./SectionNav";

function SectionNav(props: Parameters<typeof SectionTabs>[0]) {
  return (
    <>
      <SectionTabs {...props} />
      <SectionChips {...props} />
    </>
  );
}

const GROUPS = [
  {
    key: "a",
    label: "Grup A",
    items: [
      { key: "a1", label: "Satu", description: "Deskripsi satu" },
      { key: "a2", label: "Dua", description: "Deskripsi dua" },
    ],
  },
  {
    key: "b",
    label: "Grup B",
    items: [{ key: "b1", label: "Tiga", description: "Deskripsi tiga" }],
  },
];

describe("SectionNav", () => {
  it("tandai kelompok dan bagian yang aktif, deskripsinya di balik tombol i", () => {
    render(<SectionNav groups={GROUPS} activeKey="a2" onSelect={vi.fn()} />);
    expect(screen.getByRole("tab", { name: "Grup A" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: "Dua" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("Deskripsi dua")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Penjelasan Dua" }));
    expect(screen.getByText("Deskripsi dua")).toBeInTheDocument();
  });

  it("klik kelompok memilih bagian pertamanya", () => {
    const onSelect = vi.fn();
    render(<SectionNav groups={GROUPS} activeKey="a1" onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("tab", { name: "Grup B" }));
    expect(onSelect).toHaveBeenCalledWith("b1");
  });

  it("kelompok dengan satu bagian tidak menampilkan tombol bagian", () => {
    render(<SectionNav groups={GROUPS} activeKey="b1" onSelect={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Tiga" })).not.toBeInTheDocument();
    expect(screen.getByText("Tiga")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Penjelasan Tiga" }));
    expect(screen.getByText("Deskripsi tiga")).toBeInTheDocument();
  });

  it("klik bagian memanggil onSelect", () => {
    const onSelect = vi.fn();
    render(<SectionNav groups={GROUPS} activeKey="a1" onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "Dua" }));
    expect(onSelect).toHaveBeenCalledWith("a2");
  });
});
