import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import TransferCard from "./TransferCard";

const transfer = {
  transfer_no: "SJ-20240115-XYZ",
  created_at: "2024-01-15T08:00:00Z",
  from_location: "gudang",
  to_location: "cideng",
  status: "pending",
  created_by: "kasir@deera.id",
  items: [
    { kode: "D-01-OSK", size: "Midi", warna: "HITAM", qty: 5 },
    { kode: "D-02-SFN", size: "Gamis", warna: "", qty: 3 },
  ],
  notes: null,
};

const other = false;
const creator = true;
const photos = new Map([["D-01-OSK", "https://res.cloudinary.com/x/image/upload/d01.jpg"]]);

function renderCard(overrides = {}, isCreator = other) {
  const props: any = {
    transfer: { ...transfer, ...overrides },
    photos,
    isCreator,
    onOpen: vi.fn(),
    onReject: vi.fn(),
    onDelete: vi.fn(),
    onEdit: vi.fn(),
    onSuratJalan: vi.fn(),
    onDuplicate: vi.fn(),
  };
  const result = render(<TransferCard {...props} />);
  return { ...result, props };
}

const menu = async () => {
  await userEvent.click(screen.getByRole("button", { name: "Menu SJ-20240115-XYZ" }));
  return screen.getAllByRole("menuitem").map((i) => i.textContent);
};
const pick = (name: string) => userEvent.click(screen.getByRole("menuitem", { name }));

describe("TransferCard", () => {
  it("menampilkan rute, jumlah pcs dan kode, siapa dan kapan", () => {
    renderCard();
    expect(screen.getByText("Gudang → Cideng")).toBeInTheDocument();
    expect(screen.getByRole("article")).toHaveTextContent("8 pcs, 2 kode");
    expect(screen.getByRole("article")).toHaveTextContent("kasir, 15 Jan");
  });

  it("foto tiap kode, sisanya jadi +N", () => {
    const manyItems = Array.from({ length: 7 }, (_, i) => ({
      kode: `D-0${i + 1}-OSK`,
      size: "Midi",
      warna: "",
      qty: 1,
    }));
    const { container } = renderCard({ items: manyItems });
    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(screen.getByText("+3")).toBeInTheDocument();
  });

  it("menampilkan notes jika ada", () => {
    renderCard({ notes: "Dikirim hari ini" });
    expect(screen.getByText("Dikirim hari ini")).toBeInTheDocument();
  });

  it("tidak menampilkan notes saat null", () => {
    renderCard({ notes: null });
    expect(screen.queryByText("Dikirim hari ini")).not.toBeInTheDocument();
  });

  it("status approved: menampilkan siapa yang menyetujui, tombolnya Lihat isi", () => {
    renderCard({
      status: "approved",
      approved_by: "admin@deera.id",
      approved_at: "2024-01-15T09:00:00Z",
    });
    expect(screen.getByText(/✓ Disetujui admin/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Setujui/ })).not.toBeInTheDocument();
    expect(screen.getByText("Lihat isi")).toBeInTheDocument();
  });

  it("a rejected one says who refused it, a waiting one says it waits", () => {
    const { unmount } = renderCard({
      status: "rejected",
      rejected_by: "admin@deera.id",
      rejected_at: "2024-01-15T09:00:00Z",
    });
    expect(screen.getByText(/✕ Ditolak admin, 15 Jan/)).toBeInTheDocument();
    unmount();
    renderCard();
    expect(screen.getByText("Menunggu disetujui")).toBeInTheDocument();
  });

  it("Setujui membuka isi lengkapnya dulu, begitu juga tap kartunya", async () => {
    const { props } = renderCard();
    await userEvent.click(screen.getByRole("button", { name: "Setujui SJ-20240115-XYZ" }));
    await userEvent.click(screen.getByRole("button", { name: "Lihat isi SJ-20240115-XYZ" }));
    expect(props.onOpen).toHaveBeenCalledTimes(2);
    expect(props.onOpen).toHaveBeenCalledWith(
      expect.objectContaining({ transfer_no: "SJ-20240115-XYZ" }),
    );
  });

  it("menu pending untuk orang lain: Surat Jalan, Edit, Tolak, Hapus", async () => {
    renderCard({ status: "pending" }, other);
    expect(await menu()).toEqual(["Surat Jalan", "Edit", "Tolak", "Hapus"]);
  });

  it("menu pending untuk pembuatnya: tidak ada Tolak, Setujui tetap ada", async () => {
    renderCard({ status: "pending" }, creator);
    expect(await menu()).toEqual(["Surat Jalan", "Edit", "Hapus"]);
    expect(screen.getByRole("button", { name: /^Setujui/ })).toBeEnabled();
  });

  it("status rejected: tidak ada Edit atau Tolak", async () => {
    renderCard({ status: "rejected" });
    expect(await menu()).toEqual(["Surat Jalan", "Hapus"]);
  });

  it.each([
    ["Surat Jalan", "onSuratJalan"],
    ["Edit", "onEdit"],
    ["Tolak", "onReject"],
    ["Hapus", "onDelete"],
  ])("menu %s memanggil %s", async (label, handler) => {
    const { props } = renderCard();
    await menu();
    await pick(label);
    expect(props[handler]).toHaveBeenCalledWith(
      expect.objectContaining({ transfer_no: "SJ-20240115-XYZ" }),
    );
  });

  describe("Salin & Balik", () => {
    it("ada untuk transfer approved antar lokasi dikenal (gudang <-> cideng)", async () => {
      const { props } = renderCard({ status: "approved" });
      expect(await menu()).toEqual(["Surat Jalan", "Salin & Balik", "Hapus"]);
      await pick("Salin & Balik");
      expect(props.onDuplicate).toHaveBeenCalledWith(
        expect.objectContaining({ transfer_no: "SJ-20240115-XYZ" }),
      );
    });

    it("a load that went to Ngorder can come back to where it left", async () => {
      const { props } = renderCard({
        status: "approved",
        from_location: "gudang",
        to_location: "ngorder",
      });
      await menu();
      await pick("Balikin ke Gudang");
      expect(props.onDuplicate).toHaveBeenCalled();
    });

    it.each([
      ["pending", {}],
      ["rejected", {}],
      ["approved", { to_location: "Reseller Bandung" }],
    ])("tidak ada untuk %s %o", async (status, over) => {
      renderCard({ status, ...over });
      expect(await menu()).not.toContain("Salin & Balik");
    });
  });
});
