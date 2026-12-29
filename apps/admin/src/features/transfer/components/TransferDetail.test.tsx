import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: () => ({
    products: [
      { kode: "D-02-SFN", image: "https://res.cloudinary.com/x/image/upload/d02.jpg" },
      { kode: "D-01-OSK", image: null },
    ],
  }),
}));

const { default: TransferDetail } = await import("./TransferDetail");

const transfer = {
  id: "t1",
  transfer_no: "SJ-20240115-ABC",
  created_at: "2024-01-15T10:00:00Z",
  created_by: "kasir@deera.id",
  created_by_name: null,
  from_location: "gudang",
  to_location: "cideng",
  status: "pending",
  notes: null,
  items: [
    { kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 5 },
    { kode: "D-01-OSK", size: "Gamis", warna: "_", qty: 4, aggregate: true },
    { kode: "D-02-SFN", size: "Midi", warna: "NAVY", qty: 3 },
    { kode: "D-03-SFN", size: "Midi", warna: "NAVY", qty: 1 },
    { kode: "D-04-SFN", size: "Midi", warna: "NAVY", qty: 1 },
    { kode: "D-05-SFN", size: "Midi", warna: "NAVY", qty: 1 },
  ],
};

function setup(over = {}, props = {}) {
  const on = {
    onApprove: vi.fn(),
    onReject: vi.fn(),
    onSuratJalan: vi.fn(),
    onDuplicate: vi.fn(),
    onClose: vi.fn(),
  };
  render(
    <TransferDetail
      transfer={{ ...transfer, ...over } as never}
      isCreator={false}
      loading={false}
      {...on}
      {...props}
    />,
  );
  return on;
}

describe("TransferDetail", () => {
  it("menampilkan rute, total, dan SEMUA isi sebelum disetujui", () => {
    setup();
    expect(screen.getByRole("dialog", { name: "Gudang → Cideng" })).toHaveTextContent(
      "15 pcs, 5 kode",
    );
    const rows = [...document.querySelectorAll("article")].map((a) => a.textContent);
    expect(rows).toHaveLength(5);
    expect(rows[0]).toContain("D-02-SFN");
    expect(rows[1]).toContain("D-01-OSKMidi: Hitam 5Gamis: Tanpa pilih warna 49 pcs");
    expect(screen.getByText("Menunggu")).toBeInTheDocument();
    expect(screen.getByText(/dipindah dan tidak bisa dibatalkan/)).toBeInTheDocument();
  });

  it("Setujui menyebut jumlahnya dan memanggil onApprove", async () => {
    const on = setup();
    await userEvent.click(screen.getByRole("button", { name: "Setujui 15 pcs" }));
    expect(on.onApprove).toHaveBeenCalledTimes(1);
  });

  it("pembuat boleh menyetujui, tidak boleh menolak transfernya sendiri", () => {
    setup({}, { isCreator: true });
    expect(screen.getByRole("button", { name: /^Setujui/ })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Tolak" })).toBeNull();
  });

  it("orang lain bisa menolak", async () => {
    const on = setup();
    await userEvent.click(screen.getByRole("button", { name: "Tolak" }));
    expect(on.onReject).toHaveBeenCalled();
  });

  it("sedang diproses: tombol tidak bisa ditekan dua kali", () => {
    setup({}, { loading: true });
    expect(screen.getByRole("button", { name: /^Setujui/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Tolak" })).toBeDisabled();
  });

  it("sudah disetujui: tidak bisa disetujui lagi, ada Surat Jalan dan Salin & Balik", async () => {
    const on = setup({ status: "approved" });
    expect(screen.queryByRole("button", { name: /^Setujui/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Surat Jalan" }));
    await userEvent.click(screen.getByRole("button", { name: "Salin & Balik" }));
    expect(on.onSuratJalan).toHaveBeenCalled();
    expect(on.onDuplicate).toHaveBeenCalled();
  });

  it("transfer tanpa isi tetap bisa dibuka", () => {
    setup({ items: [] });
    expect(screen.getByRole("dialog")).toHaveTextContent("0 pcs, 0 kode");
  });
});
