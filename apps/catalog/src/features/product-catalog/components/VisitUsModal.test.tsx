import { fireEvent, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../../../../../test/helpers/renderWithRouter.jsx";
import VisitUsModal from "./VisitUsModal";

function renderModal(props: ComponentProps<typeof VisitUsModal>) {
  return renderWithRouter({
    initialPath: "/catalog",
    routes: {
      "/catalog": () => <VisitUsModal {...props} />,
      "/pasar/$slug": () => <div>MARKET-PAGE</div>,
    },
  });
}

describe("VisitUsModal", () => {
  it("tidak render apa pun saat open=false", async () => {
    await renderModal({ open: false, onClose: () => {} });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.queryByText("Kunjungi Toko")).toBeNull();
  });

  it("render judul & info lokasi saat open=true", async () => {
    await renderModal({ open: true, onClose: () => {} });
    expect(screen.getByText("Kunjungi Toko")).toBeInTheDocument();
    expect(screen.getByText("Pasar Tasik Cideng")).toBeInTheDocument();
    expect(screen.getByText("Pasar Sandang Tegalgubug")).toBeInTheDocument();
  });

  it("links each market to its own page and closes the modal", async () => {
    const onClose = vi.fn();
    await renderModal({ open: true, onClose });
    const links = screen.getAllByRole("link", { name: /Info lapak/ });
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "/pasar/tasik-cideng",
      "/pasar/tegalgubug",
    ]);
    fireEvent.click(links[0]!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("klik backdrop memanggil onClose", async () => {
    const onClose = vi.fn();
    await renderModal({ open: true, onClose });
    fireEvent.click(document.querySelector(".aurum-modal-scrim")!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("klik tombol X memanggil onClose", async () => {
    const onClose = vi.fn();
    await renderModal({ open: true, onClose });
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("link WhatsApp mengarah ke wa.me", async () => {
    await renderModal({ open: true, onClose: () => {} });
    const link = screen.getByText("Tanya via WhatsApp").closest("a");
    expect(link).toHaveAttribute("href", "https://wa.me/62811947254");
  });

  it("klik footer tersembunyi memanggil onClose & redirect ke ADMIN_URL", async () => {
    const onClose = vi.fn();
    await renderModal({ open: true, onClose });
    const originalLocation = window.location;
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { href: "http://localhost:3000/" },
    });

    fireEvent.click(screen.getByText(`DEERA © ${new Date().getFullYear()}`));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(window.location.href).toBe("https://admin.deera.id");

    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
  });
});

describe("VisitUsModal — info grosir", () => {
  it("menampilkan ketentuan khusus grosir per seri", async () => {
    await renderModal({ open: true, onClose: () => {} });
    expect(screen.getByText("Khusus Grosir")).toBeInTheDocument();
    expect(screen.getByText(/belum melayani\s+pembelian satuan/)).toBeInTheDocument();
    expect(screen.queryByText(/Lihat cara order/)).toBeNull();
  });

  it("klik 'Lihat cara order' menutup modal & membuka info grosir", async () => {
    const onClose = vi.fn();
    const onGrosirInfo = vi.fn();
    await renderModal({ open: true, onClose, onGrosirInfo });
    fireEvent.click(screen.getByText(/Lihat cara order/));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onGrosirInfo).toHaveBeenCalledTimes(1);
  });
});
