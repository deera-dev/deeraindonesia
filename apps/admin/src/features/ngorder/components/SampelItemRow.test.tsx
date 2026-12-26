import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SampelItemRow from "./SampelItemRow";

function setup(status) {
  const p = { onMarkDipilih: vi.fn(), onMarkTidakDipilih: vi.fn(), onUndo: vi.fn() };
  render(
    <SampelItemRow
      item={{ id: "i1", kode: "D-01-OSK", nama: "Gamis", status } as never}
      busy={false}
      {...p}
    />,
  );
  return p;
}

describe("SampelItemRow", () => {
  it("sampel menunggu punya tombol Diambil dan Tidak diambil", () => {
    const p = setup("pending");
    fireEvent.click(screen.getByRole("button", { name: "Diambil" }));
    fireEvent.click(screen.getByRole("button", { name: "Tidak diambil" }));
    expect(p.onMarkDipilih).toHaveBeenCalled();
    expect(p.onMarkTidakDipilih).toHaveBeenCalled();
  });

  it("sampel yang sudah ditandai bisa dikembalikan", () => {
    const p = setup("dipilih");
    fireEvent.click(screen.getByRole("button", { name: "Kembalikan" }));
    expect(p.onUndo).toHaveBeenCalled();
  });
});
