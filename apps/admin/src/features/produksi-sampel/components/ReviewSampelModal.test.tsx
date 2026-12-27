import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/cloudinary", () => ({ cldUrl: (u: string) => u ?? "" }));
vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import type { DecisionsMap, Sampel } from "../schema";
import ReviewSampelModal from "./ReviewSampelModal";

const batch: Sampel[] = [
  { id: "a", nomor: "SPL-A", nama: "Gamis A", tanggal: "2026-12-01", status: "draft" },
  { id: "b", nomor: "SPL-B", nama: "Gamis B", tanggal: "2026-12-01", status: "draft" },
];

function Harness({ onSave }: { onSave: (d: DecisionsMap) => void }) {
  const [d, setD] = useState<DecisionsMap>({
    a: { choice: null, catatan: "", alasan: "" },
    b: { choice: null, catatan: "", alasan: "" },
  });
  return (
    <ReviewSampelModal
      batch={batch}
      decisions={d}
      onDecision={(id, dec) => setD((p) => ({ ...p, [id]: dec }))}
      onSave={onSave}
      onClose={() => {}}
      loading={false}
    />
  );
}

describe("ReviewSampelModal", () => {
  it("tombol Terima, Tahan, Tolak tanpa simbol", () => {
    render(<Harness onSave={vi.fn()} />);
    expect(screen.getAllByRole("button", { name: "Terima" })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Tahan" })).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Tolak" })).toHaveLength(2);
    expect(screen.getByText("Nilai Sampel")).toBeInTheDocument();
  });

  it("Tolak meminta alasan, lalu simpan mengirim keputusan", async () => {
    const onSave = vi.fn();
    render(<Harness onSave={onSave} />);
    await userEvent.click(screen.getAllByRole("button", { name: "Terima" })[0]!);
    await userEvent.click(screen.getAllByRole("button", { name: "Tolak" })[0]!);
    expect(screen.getByText(/Isi alasan penolakan/)).toBeInTheDocument();
    await userEvent.type(screen.getByPlaceholderText("Tuliskan alasan..."), "Jahitan miring");
    await userEvent.click(screen.getByRole("button", { name: "Simpan 2 Keputusan" }));
    expect(onSave).toHaveBeenCalledWith({
      a: { choice: "approve", catatan: "", alasan: "" },
      b: { choice: "reject", catatan: "", alasan: "Jahitan miring" },
    });
  });
});
