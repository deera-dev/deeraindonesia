import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const markMock = vi.fn();
vi.mock("../hooks", () => ({
  useMarkTargetMutation: () => ({ mutate: markMock }),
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

beforeEach(() => vi.clearAllMocks());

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
});
