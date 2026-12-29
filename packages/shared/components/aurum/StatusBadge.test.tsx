import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusBadge } from "./StatusBadge";

describe("StatusBadge", () => {
  it.each([
    ["menunggu", "Menunggu", "warning"],
    ["disetujui", "Disetujui", "success"],
    ["lunas", "Lunas", "success"],
    ["ditolak", "Ditolak", "danger"],
    ["batal", "Batal", "danger"],
    ["draf", "Draf", "neutral"],
  ] as const)("%s -> label %s, warna %s", (status, label, tone) => {
    render(<StatusBadge status={status} />);
    expect(screen.getByText(label).parentElement).toHaveClass(`aurum-badge--${tone}`);
  });

  it("label bisa diganti", () => {
    render(<StatusBadge status="selesai" label="Sudah Dikirim" />);
    expect(screen.getByText("Sudah Dikirim")).toBeInTheDocument();
  });
});
