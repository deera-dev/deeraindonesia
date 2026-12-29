import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const markMock = vi.fn();
const markState = { isPending: false };
vi.mock("../hooks", () => ({
  useMarkTargetMutation: () => ({ mutate: markMock, isPending: markState.isPending }),
}));
vi.mock("../../produk/components/ProductCodeCard", () => ({ default: () => null }));
vi.mock("./useBlastFotoProduk", () => ({
  useBlastFotoProduk: () => ({
    blastProducts: [],
    productFiles: null,
    preparingPhotos: false,
    cardRefs: { current: [] },
  }),
  firstUkuranBerharga: () => null,
}));

const { default: BlastCampaignDetail } = await import("./BlastCampaignDetail");

const campaign = {
  id: "c1",
  nama: "Promo Lebaran",
  message: "Halo",
  product_kodes: [] as unknown[],
};
const targets = [
  { id: "t1", nama: "Toko A", no_hp: "0812", status: "pending" },
  { id: "t2", nama: "Toko B", no_hp: "0813", status: "terkirim" },
];

const openMock = vi.fn();
beforeEach(() => {
  vi.clearAllMocks();
  markState.isPending = false;
  vi.stubGlobal("open", openMock);
});

const show = (list: unknown[], message = "Halo {{nama}}") =>
  render(
    <BlastCampaignDetail
      campaign={{ ...campaign, message } as never}
      targets={list as never}
      onClose={() => {}}
    />,
  );
const card = () => screen.getByRole("region", { name: "Penerima berikutnya" });

describe("BlastCampaignDetail", () => {
  it("tampil sebagai Modal Aurum dengan progres", () => {
    render(
      <BlastCampaignDetail
        campaign={campaign as never}
        targets={targets as never}
        onClose={() => {}}
      />,
    );
    expect(screen.getByRole("dialog", { name: "Promo Lebaran" })).toBeInTheDocument();
    expect(screen.getByText("1/2 terkirim")).toBeInTheDocument();
  });

  it("Lewati menandai target dilewati", () => {
    render(
      <BlastCampaignDetail
        campaign={campaign as never}
        targets={targets as never}
        onClose={() => {}}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Lewati" }));
    expect(markMock).toHaveBeenCalledWith({ targetId: "t1", status: "dilewati" });
  });

  it("memanggil onClose lewat tombol Tutup", () => {
    const onClose = vi.fn();
    render(
      <BlastCampaignDetail
        campaign={campaign as never}
        targets={targets as never}
        onClose={onClose}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("kartu berikutnya menunjuk penerima pertama yang belum dikirimi, bukan yang sudah", () => {
    show([
      { id: "a", nama: "Toko A", no_hp: "0811", status: "terkirim" },
      { id: "b", nama: "Toko B", no_hp: "0812", status: "dilewati" },
      { id: "c", nama: "Toko C", no_hp: "0813", status: "pending" },
      { id: "d", nama: "Toko D", no_hp: "0814", status: "pending" },
    ]);
    expect(card()).toHaveTextContent("Toko C");
    expect(card()).toHaveTextContent("3 dari 4");
  });

  it("Kirim WA membuka WhatsApp dengan pesan yang sama lalu menandai terkirim", () => {
    show(targets);
    expect(openMock).not.toHaveBeenCalled();
    fireEvent.click(within(card()).getByRole("button", { name: "Kirim WA" }));
    expect(openMock).toHaveBeenCalledTimes(1);
    expect(openMock).toHaveBeenCalledWith("https://wa.me/62812?text=Halo%20Toko%20A", "_blank");
    expect(markMock).toHaveBeenCalledWith({ targetId: "t1", status: "terkirim" });
  });

  it("selama menyimpan tanda, tombol mati supaya orang yang sama tidak terkirim dua kali", () => {
    markState.isPending = true;
    show(targets);
    expect(within(card()).getByRole("button", { name: "Kirim WA" })).toBeDisabled();
  });

  it("yang tanpa nomor ditaruh belakangan dan cuma bisa dilewati", () => {
    show([
      { id: "a", nama: "Toko A", no_hp: "", status: "pending" },
      { id: "b", nama: "Toko B", no_hp: "0812", status: "pending" },
    ]);
    expect(card()).toHaveTextContent("Toko B");
    expect(screen.getByRole("button", { name: "Kirim WA ke Toko A" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Menu Toko A" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Lewati" }));
    expect(markMock).toHaveBeenCalledWith({ targetId: "a", status: "dilewati" });
  });

  it("daftar tetap bisa kirim ke orang tertentu dan mengembalikan yang sudah", () => {
    show([...targets, { id: "t3", nama: "Toko C", no_hp: "0814", status: "pending" }]);
    fireEvent.click(screen.getByRole("button", { name: "Kirim WA ke Toko C" }));
    expect(markMock).toHaveBeenCalledWith({ targetId: "t3", status: "terkirim" });
    fireEvent.click(screen.getByRole("button", { name: "Kembalikan" }));
    expect(markMock).toHaveBeenCalledWith({ targetId: "t2", status: "pending" });
  });

  it("semua selesai: kartu berikutnya diganti kabar selesai", () => {
    show([targets[1]]);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
    expect(screen.getByText("Semua penerima sudah selesai.")).toBeInTheDocument();
  });
});
