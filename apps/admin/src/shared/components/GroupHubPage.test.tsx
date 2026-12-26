import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter as MemoryRouter } from "../testing/TestRouter";

vi.mock("./AdminSidebar", () => ({ default: () => null }));
vi.mock("./AdminBottomNav", () => ({ default: () => null }));
vi.mock("./ProfileMenu", () => ({ default: () => <div>ProfileMenu</div> }));
vi.mock("@deera/shared/features/transfers/hooks", () => ({
  usePendingTransferCount: vi.fn(),
}));

import { usePendingTransferCount } from "@deera/shared/features/transfers/hooks";
import GroupHubPage from "./GroupHubPage";

function renderHub(group) {
  return render(
    <MemoryRouter>
      <GroupHubPage group={group} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usePendingTransferCount).mockReturnValue(0);
});

describe("GroupHubPage", () => {
  it("menampilkan judul kelompok dan tiap halaman dengan penjelasan satu kalimat", () => {
    renderHub("stok");
    expect(screen.getByRole("heading", { name: "Produk & Stok" })).toBeInTheDocument();
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(6);
    expect(screen.getByRole("link", { name: /Hitung Stok/ })).toHaveTextContent(
      "Hitung stok fisik per lokasi.",
    );
    expect(screen.getByRole("link", { name: /Hitung Stok/ })).toHaveAttribute(
      "href",
      "/stok/hitung",
    );
  });

  it("angka transfer menunggu tampil di Transfer Stok", () => {
    vi.mocked(usePendingTransferCount).mockReturnValue(4);
    renderHub("stok");
    expect(screen.getByRole("link", { name: /Transfer Stok/ })).toHaveTextContent("4");
  });

  it("hub Produksi memakai nama HPP dan CMT apa adanya", () => {
    renderHub("produksi");
    expect(screen.getByRole("link", { name: /^HPP/ })).toHaveAttribute("href", "/produksi/hpp");
    expect(screen.getByRole("link", { name: /^CMT/ })).toHaveAttribute("href", "/produksi/vendor");
  });

  it("memuat tombol profil untuk HP", () => {
    renderHub("laporan");
    expect(screen.getByText("ProfileMenu")).toBeInTheDocument();
  });
});
