import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  fmtRp: vi.fn((v) => `Rp${v}`),
  fmtTanggalPendek: vi.fn((v) => v || ""),
}));

import TindakanList from "./TindakanList";

function renderList(items) {
  const handlers = { onBuatGajian: vi.fn(), onBukaGajian: vi.fn(), onPettycash: vi.fn() };
  render(<TindakanList items={items} {...handlers} />);
  return handlers;
}

describe("TindakanList", () => {
  it("says nothing needs doing when the list is empty", () => {
    renderList([]);
    expect(screen.getByText("Tidak ada yang perlu dikerjakan sekarang.")).toBeInTheDocument();
  });

  it("shows a missing gajian with a Buat button", () => {
    const h = renderList([{ key: "a", kind: "gajian-baru", tanggal: "2026-07-04" }]);
    expect(screen.getByText("Gajian Sabtu 2026-07-04 belum dibuat.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Buat"));
    expect(h.onBuatGajian).toHaveBeenCalled();
  });

  it("shows an unlocked gajian with a Buka button", () => {
    const h = renderList([
      { key: "b", kind: "gajian-draft", tanggal: "2026-06-27", gajianId: "g2" },
    ]);
    expect(screen.getByText("Gajian Sabtu 2026-06-27 belum dikunci.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Buka"));
    expect(h.onBukaGajian).toHaveBeenCalledWith("g2");
  });

  it("shows empty and negative petty cash", () => {
    const h = renderList([{ key: "c", kind: "pettycash-habis", saldo: 0 }]);
    expect(screen.getByText("Saldo Petty Cash habis.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Isi Ulang"));
    expect(h.onPettycash).toHaveBeenCalled();
  });

  it("shows how much petty cash is below zero", () => {
    renderList([{ key: "c", kind: "pettycash-habis", saldo: -25000 }]);
    expect(screen.getByText("Saldo Petty Cash minus Rp25000.")).toBeInTheDocument();
  });
});
